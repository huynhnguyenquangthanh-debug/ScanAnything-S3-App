package com.example.data

import android.content.ContentResolver
import android.net.Uri
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.MultipartBody
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody
import okhttp3.RequestBody.Companion.toRequestBody
import okio.BufferedSink
import org.json.JSONException
import java.io.Closeable
import java.io.EOFException
import java.io.IOException
import java.net.ConnectException
import java.net.SocketException
import java.net.SocketTimeoutException
import java.net.UnknownHostException
import java.util.concurrent.TimeUnit

class Esp32ApiClient(
    private val wifiSocketProvider: WifiBoundSocketProvider? = null
) : Closeable {

    companion object {
        private const val MAX_JSON_RESPONSE_BYTES = 2L * 1024L * 1024L
    }

    private val baseClient = OkHttpClient.Builder()
        .connectTimeout(4, TimeUnit.SECONDS)
        .readTimeout(8, TimeUnit.SECONDS)
        .writeTimeout(8, TimeUnit.SECONDS)
        .retryOnConnectionFailure(false)
        .build()

    private fun clientFor(
        isPrivateLan: Boolean,
        connectSec: Long = 4,
        readSec: Long = 8,
        writeSec: Long = 8
    ): OkHttpClient {
        val builder = baseClient.newBuilder()
            .connectTimeout(connectSec, TimeUnit.SECONDS)
            .readTimeout(readSec, TimeUnit.SECONDS)
            .writeTimeout(writeSec, TimeUnit.SECONDS)
        if (isPrivateLan) {
            wifiSocketProvider?.socketFactoryForPrivateLan()?.let { sf ->
                builder.socketFactory(sf)
            }
        }
        return builder.build()
    }

    suspend fun getStatus(baseUrl: String, quickTimeout: Boolean = false): ApiResult<ModuleStatus> =
        executeText(
            baseUrl = baseUrl,
            pathSegments = listOf("api", "status"),
            method = "GET",
            connectSec = if (quickTimeout) 2 else 4,
            readSec = if (quickTimeout) 3 else 5
        ) { Esp32JsonParser.parseModuleStatus(it) }

    suspend fun scanWifi(baseUrl: String): ApiResult<List<WifiNetwork>> =
        executeText(
            baseUrl = baseUrl,
            pathSegments = listOf("api", "wifi"),
            method = "GET",
            readSec = 10
        ) { Esp32JsonParser.parseWifiList(it) }

    suspend fun scanBle(baseUrl: String, durationMs: Int = 4000): ApiResult<List<BleDevice>> =
        executeText(
            baseUrl = baseUrl,
            pathSegments = listOf("api", "ble"),
            queryParams = mapOf("ms" to durationMs.coerceIn(1000, 15000).toString()),
            method = "GET",
            readSec = 12
        ) { Esp32JsonParser.parseBleList(it) }

    suspend fun getAliases(baseUrl: String): ApiResult<List<DeviceAlias>> =
        executeText(
            baseUrl = baseUrl,
            pathSegments = listOf("api", "aliases"),
            method = "GET",
            readSec = 6
        ) { Esp32JsonParser.parseAliases(it) }

    suspend fun saveAlias(baseUrl: String, mac: String, name: String): ApiResult<Unit> =
        executeText(
            baseUrl = baseUrl,
            pathSegments = listOf("api", "aliases"),
            queryParams = mapOf(
                "mac" to Esp32UrlValidator.normalizeMac(mac),
                "name" to Esp32UrlValidator.sanitizeAliasName(name)
            ),
            method = "POST",
            readSec = 6
        ) { Unit }

    suspend fun deleteAlias(baseUrl: String, mac: String): ApiResult<Unit> =
        executeText(
            baseUrl = baseUrl,
            pathSegments = listOf("api", "aliases"),
            queryParams = mapOf("mac" to Esp32UrlValidator.normalizeMac(mac)),
            method = "DELETE",
            readSec = 6
        ) { Unit }

    suspend fun getSystemInfo(baseUrl: String): ApiResult<SystemInfo> =
        executeText(
            baseUrl = baseUrl,
            pathSegments = listOf("api", "sysinfo"),
            method = "GET",
            readSec = 6
        ) { Esp32JsonParser.parseSystemInfo(it) }

    suspend fun setLed(baseUrl: String, color: RgbColor): ApiResult<Unit> {
        val c = color.clamped()
        return executeText(
            baseUrl = baseUrl,
            pathSegments = listOf("api", "led"),
            queryParams = mapOf(
                "r" to c.r.toString(),
                "g" to c.g.toString(),
                "b" to c.b.toString()
            ),
            method = "GET",
            readSec = 4
        ) { Unit }
    }

    suspend fun reboot(baseUrl: String): ApiResult<Unit> = withContext(Dispatchers.IO) {
        val valid = when (val res = Esp32UrlValidator.validate(baseUrl)) {
            is UrlValidationResult.Invalid -> return@withContext ApiResult.Failure(res.error)
            is UrlValidationResult.Valid -> res
        }
        val url = valid.httpUrl.newBuilder()
            .addPathSegment("api")
            .addPathSegment("reboot")
            .build()
        val request = Request.Builder()
            .url(url)
            .post(ByteArray(0).toRequestBody(null))
            .build()
        try {
            clientFor(valid.isPrivateLan, connectSec = 3, readSec = 4).newCall(request).execute().use { response ->
                if (response.isSuccessful) {
                    ApiResult.Success(Unit)
                } else {
                    ApiResult.Failure(AppError.HttpCode(response.code))
                }
            }
        } catch (_: EOFException) {
            // ESP32 often reboots before flushing the HTTP response.
            ApiResult.Success(Unit)
        } catch (e: SocketException) {
            if (e is ConnectException) ApiResult.Failure(AppError.Unreachable) else ApiResult.Success(Unit)
        } catch (e: SocketTimeoutException) {
            ApiResult.Failure(AppError.Timeout)
        } catch (_: IOException) {
            ApiResult.Failure(AppError.Unreachable)
        }
    }

    suspend fun uploadOta(
        baseUrl: String,
        contentResolver: ContentResolver,
        fileUri: Uri,
        fileName: String,
        fileSizeBytes: Long,
        onProgress: (Int) -> Unit
    ): ApiResult<Unit> = withContext(Dispatchers.IO) {
        val valid = when (val res = Esp32UrlValidator.validate(baseUrl)) {
            is UrlValidationResult.Invalid -> return@withContext ApiResult.Failure(res.error)
            is UrlValidationResult.Valid -> res
        }
        val url = valid.httpUrl.newBuilder()
            .addPathSegment("api")
            .addPathSegment("ota")
            .build()
        val safeName = fileName.replace(Regex("[^A-Za-z0-9._-]"), "_").ifBlank { "firmware.bin" }
        val fileBody = object : RequestBody() {
            override fun contentType() = "application/octet-stream".toMediaType()
            override fun contentLength(): Long = if (fileSizeBytes > 0L) fileSizeBytes else -1L
            override fun writeTo(sink: BufferedSink) {
                val stream = contentResolver.openInputStream(fileUri)
                    ?: throw IOException("Cannot open OTA stream")
                stream.use { input ->
                    val buffer = ByteArray(16 * 1024)
                    var uploaded = 0L
                    var lastPercent = -1
                    while (true) {
                        val read = input.read(buffer)
                        if (read == -1) break
                        sink.write(buffer, 0, read)
                        uploaded += read
                        if (fileSizeBytes > 0L) {
                            val percent = ((uploaded * 100L) / fileSizeBytes).toInt().coerceIn(0, 100)
                            if (percent != lastPercent) {
                                lastPercent = percent
                                onProgress(percent)
                            }
                        }
                    }
                    sink.flush()
                    if (lastPercent < 100) onProgress(100)
                }
            }
        }
        val multipart = MultipartBody.Builder()
            .setType(MultipartBody.FORM)
            .addFormDataPart("update", safeName, fileBody)
            .build()
        val request = Request.Builder()
            .url(url)
            .post(multipart)
            .build()
        try {
            clientFor(valid.isPrivateLan, connectSec = 5, readSec = 90, writeSec = 90)
                .newCall(request)
                .execute()
                .use { response ->
                    if (response.isSuccessful) {
                        ApiResult.Success(Unit)
                    } else {
                        ApiResult.Failure(AppError.HttpCode(response.code))
                    }
                }
        } catch (_: SocketTimeoutException) {
            ApiResult.Failure(AppError.Timeout)
        } catch (_: IOException) {
            ApiResult.Failure(AppError.Unreachable)
        }
    }

    private suspend fun <T> executeText(
        baseUrl: String,
        pathSegments: List<String>,
        queryParams: Map<String, String> = emptyMap(),
        method: String,
        connectSec: Long = 4,
        readSec: Long = 8,
        parser: (String) -> T
    ): ApiResult<T> = withContext(Dispatchers.IO) {
        val valid = when (val res = Esp32UrlValidator.validate(baseUrl)) {
            is UrlValidationResult.Invalid -> return@withContext ApiResult.Failure(res.error)
            is UrlValidationResult.Valid -> res
        }
        val urlBuilder = valid.httpUrl.newBuilder()
        pathSegments.forEach { urlBuilder.addPathSegment(it) }
        queryParams.forEach { (k, v) -> urlBuilder.addQueryParameter(k, v) }

        val reqBuilder = Request.Builder()
            .url(urlBuilder.build())
            .header("Accept", "application/json")
        when (method) {
            "GET" -> reqBuilder.get()
            "POST" -> reqBuilder.post(ByteArray(0).toRequestBody(null))
            "DELETE" -> reqBuilder.delete()
            else -> reqBuilder.get()
        }

        try {
            clientFor(valid.isPrivateLan, connectSec = connectSec, readSec = readSec)
                .newCall(reqBuilder.build())
                .execute()
                .use { response ->
                    val bodyStr = response.peekBody(MAX_JSON_RESPONSE_BYTES).string()
                    if (!response.isSuccessful) {
                        return@withContext ApiResult.Failure(AppError.HttpCode(response.code))
                    }
                    try {
                        ApiResult.Success(parser(bodyStr))
                    } catch (_: JSONException) {
                        ApiResult.Failure(AppError.ParseError)
                    } catch (_: IllegalArgumentException) {
                        ApiResult.Failure(AppError.ParseError)
                    }
                }
        } catch (_: SocketTimeoutException) {
            ApiResult.Failure(AppError.Timeout)
        } catch (_: UnknownHostException) {
            ApiResult.Failure(AppError.Unreachable)
        } catch (_: ConnectException) {
            ApiResult.Failure(AppError.Unreachable)
        } catch (_: IOException) {
            ApiResult.Failure(AppError.Unreachable)
        }
    }

    override fun close() {
        wifiSocketProvider?.close()
    }
}
