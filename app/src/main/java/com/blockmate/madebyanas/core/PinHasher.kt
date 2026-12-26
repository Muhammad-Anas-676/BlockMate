package com.blockmate.madebyanas.core

import java.security.MessageDigest
import java.security.SecureRandom
import java.util.Base64
import javax.crypto.SecretKeyFactory
import javax.crypto.spec.PBEKeySpec

/** Salted PBKDF2 hash of the settings PIN. The PIN itself is never stored. Call off the main thread. */
object PinHasher {
    private const val ITERATIONS = 600_000

    fun isValidPin(pin: String) = pin.length in 4..8 && pin.all { it in '0'..'9' }

    fun create(pin: String): String {
        val salt = ByteArray(16).also { SecureRandom().nextBytes(it) }
        val encoder = Base64.getEncoder()
        return encoder.encodeToString(salt) + ":" + encoder.encodeToString(derive(pin, salt))
    }

    fun verify(pin: String, stored: String): Boolean {
        val parts = stored.split(':')
        if (parts.size != 2 || pin.isEmpty()) return false
        val decoder = Base64.getDecoder()
        return MessageDigest.isEqual(derive(pin, decoder.decode(parts[0])), decoder.decode(parts[1]))
    }

    private fun derive(pin: String, salt: ByteArray): ByteArray {
        val spec = PBEKeySpec(pin.toCharArray(), salt, ITERATIONS, 256)
        return try {
            SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).encoded
        } finally {
            spec.clearPassword()
        }
    }
}
