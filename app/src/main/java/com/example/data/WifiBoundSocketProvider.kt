package com.example.data

import android.content.Context
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.net.NetworkRequest
import java.io.Closeable
import java.util.concurrent.atomic.AtomicReference
import javax.net.SocketFactory

/**
 * Tracks an unvalidated Wi-Fi network (typical for an ESP32-S3 SoftAP such as 192.168.4.1)
 * so private-LAN HTTP calls stay routed over Wi-Fi even when cellular data is enabled.
 */
class WifiBoundSocketProvider(context: Context) : Closeable {
    private val connectivityManager =
        context.applicationContext.getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager
    private val unvalidatedWifiNetwork = AtomicReference<Network?>(null)
    private var registered = false

    private val callback = object : ConnectivityManager.NetworkCallback() {
        override fun onAvailable(network: Network) {
            updateNetwork(network, connectivityManager?.getNetworkCapabilities(network))
        }

        override fun onCapabilitiesChanged(network: Network, caps: NetworkCapabilities) {
            updateNetwork(network, caps)
        }

        override fun onLost(network: Network) {
            unvalidatedWifiNetwork.compareAndSet(network, null)
        }
    }

    init {
        try {
            val request = NetworkRequest.Builder()
                .addTransportType(NetworkCapabilities.TRANSPORT_WIFI)
                .removeCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
                .build()
            connectivityManager?.registerNetworkCallback(request, callback)
            registered = true
        } catch (_: SecurityException) {
            registered = false
        } catch (_: RuntimeException) {
            registered = false
        }
    }

    private fun updateNetwork(network: Network, caps: NetworkCapabilities?) {
        if (caps == null) return
        val isWifi = caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)
        val hasValidatedInternet = caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED)
        if (isWifi && !hasValidatedInternet) {
            unvalidatedWifiNetwork.set(network)
        } else {
            unvalidatedWifiNetwork.compareAndSet(network, null)
        }
    }

    fun socketFactoryForPrivateLan(): SocketFactory? = unvalidatedWifiNetwork.get()?.socketFactory

    override fun close() {
        if (registered) {
            try {
                connectivityManager?.unregisterNetworkCallback(callback)
            } catch (_: RuntimeException) {
                // Already unregistered or framework error.
            }
            registered = false
        }
        unvalidatedWifiNetwork.set(null)
    }
}
