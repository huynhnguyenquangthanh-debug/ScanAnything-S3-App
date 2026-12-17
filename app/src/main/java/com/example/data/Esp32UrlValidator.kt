package com.example.data

import okhttp3.HttpUrl
import okhttp3.HttpUrl.Companion.toHttpUrlOrNull
import java.util.Locale

sealed interface UrlValidationResult {
    data class Valid(val normalized: String, val httpUrl: HttpUrl, val isPrivateLan: Boolean) : UrlValidationResult
    data class Invalid(val error: AppError) : UrlValidationResult
}

object Esp32UrlValidator {
    const val DEFAULT_BASE_URL = "http://192.168.4.1"
    private const val MAX_ALIAS_LENGTH = 48
    private val MAC_REGEX = Regex("^[0-9A-Fa-f]{2}([:-][0-9A-Fa-f]{2}){5}$")
    private val IPV4_REGEX = Regex("^(\\d{1,3})\\.(\\d{1,3})\\.(\\d{1,3})\\.(\\d{1,3})$")

    fun validate(rawInput: String): UrlValidationResult {
        val trimmed = rawInput.trim().trimEnd('/')
        if (trimmed.isEmpty()) return UrlValidationResult.Invalid(AppError.InvalidUrl)

        val candidate = if (trimmed.startsWith("http://", ignoreCase = true) ||
            trimmed.startsWith("https://", ignoreCase = true)
        ) {
            trimmed
        } else if (trimmed.contains("://")) {
            return UrlValidationResult.Invalid(AppError.InvalidUrl)
        } else {
            "http://$trimmed"
        }

        val parsed = candidate.toHttpUrlOrNull()
            ?: return UrlValidationResult.Invalid(AppError.InvalidUrl)

        if (parsed.scheme != "http" && parsed.scheme != "https") {
            return UrlValidationResult.Invalid(AppError.InvalidUrl)
        }
        if (parsed.username.isNotEmpty() || parsed.password.isNotEmpty()) {
            return UrlValidationResult.Invalid(AppError.InvalidUrl)
        }
        if (parsed.query != null || parsed.fragment != null) {
            return UrlValidationResult.Invalid(AppError.InvalidUrl)
        }

        val host = parsed.host.lowercase(Locale.US)
        if (host.isEmpty()) return UrlValidationResult.Invalid(AppError.InvalidUrl)

        if (isCloudMetadataHost(host)) {
            return UrlValidationResult.Invalid(AppError.MetadataBlocked)
        }

        val isPrivateLan = isLocalOrLanHost(host)
        if (parsed.scheme == "http" && !isPrivateLan) {
            return UrlValidationResult.Invalid(AppError.PublicHttpBlocked)
        }

        val defaultPort = if (parsed.scheme == "https") 443 else 80
        val portSuffix = if (parsed.port == defaultPort) "" else ":${parsed.port}"
        val cleanPath = parsed.encodedPath.trimEnd('/')
        val normalized = "${parsed.scheme}://${formatHost(parsed.host)}$portSuffix$cleanPath"

        return UrlValidationResult.Valid(normalized, parsed, isPrivateLan)
    }

    private fun formatHost(host: String): String =
        if (host.contains(':') && !host.startsWith('[')) "[$host]" else host

    private fun isCloudMetadataHost(host: String): Boolean {
        return host == "169.254.169.254" ||
            host == "metadata.google.internal" ||
            host == "metadata" ||
            host == "100.100.100.200"
    }

    internal fun isLocalOrLanHost(host: String): Boolean {
        if (host == "localhost" || host == "::1" || host.endsWith(".local") || host.endsWith(".lan") || host.endsWith(".home")) {
            return true
        }
        val match = IPV4_REGEX.matchEntire(host) ?: return false
        val octets = match.groupValues.drop(1).map { it.toIntOrNull() ?: return false }
        if (octets.any { it !in 0..255 }) return false
        val (a, b, _, _) = octets
        return when {
            a == 10 -> true
            a == 172 && b in 16..31 -> true
            a == 192 && b == 168 -> true
            a == 127 -> true
            a == 169 && b == 254 -> true // metadata already rejected above
            else -> false
        }
    }

    fun normalizeMac(raw: String): String =
        raw.trim().replace('-', ':').uppercase(Locale.US)

    fun isValidMac(raw: String): Boolean =
        MAC_REGEX.matches(raw.trim())

    fun sanitizeAliasName(raw: String): String =
        raw.trim().replace(Regex("[\\r\\n\\t]+"), " ").take(MAX_ALIAS_LENGTH)

    fun isValidAliasName(raw: String): Boolean {
        val cleaned = raw.trim()
        return cleaned.isNotEmpty() && cleaned.length <= MAX_ALIAS_LENGTH
    }
}
