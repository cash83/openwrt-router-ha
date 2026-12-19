package it.casa.wifi;

import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Arrays;

/**
 * The proof a GL.iNet router asks for instead of the password: the crypt(3)
 * hash of the password, hashed again with a number used once. No Android
 * classes here, so it can be checked on a computer.
 */
final class GlinetHash {

    private static final String ITOA = "./0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

    private GlinetHash() {
    }

    /** hash(user:crypt(password):nonce), in hexadecimal. */
    static String proof(String user, String password, String salt, int algorithm, String nonce,
                        String method) throws Exception {
        String name;
        switch (method == null ? "md5" : method) {
            case "md5": name = "MD5"; break;
            case "sha256": name = "SHA-256"; break;
            case "sha512": name = "SHA-512"; break;
            default: throw new IllegalArgumentException("unknown login method " + method);
        }
        String text = user + ":" + crypt(password, salt, algorithm) + ":" + nonce;
        StringBuilder out = new StringBuilder();
        for (byte b : MessageDigest.getInstance(name).digest(text.getBytes(StandardCharsets.UTF_8))) {
            out.append(Character.forDigit((b >> 4) & 15, 16)).append(Character.forDigit(b & 15, 16));
        }
        return out.toString();
    }

    /** crypt(3) for the formats GL.iNet firmware uses: 1 (MD5), 5 (SHA-256) and 6 (SHA-512). */
    static String crypt(String password, String salt, int algorithm) throws Exception {
        byte[] secret = password.getBytes(StandardCharsets.UTF_8);
        byte[] seed = salt.getBytes(StandardCharsets.UTF_8);
        if (algorithm == 1) {
            return md5(secret, Arrays.copyOf(seed, Math.min(seed.length, 8)));
        }
        if (algorithm == 5 || algorithm == 6) {
            return sha(secret, Arrays.copyOf(seed, Math.min(seed.length, 16)), algorithm == 5);
        }
        throw new IllegalArgumentException("unknown password format " + algorithm);
    }

    private static byte[] join(byte[]... parts) {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        for (byte[] part : parts) {
            out.write(part, 0, part.length);
        }
        return out.toByteArray();
    }

    private static byte[] spread(byte[] digest, int length) {
        byte[] out = new byte[length];
        for (int i = 0; i < length; i++) {
            out[i] = digest[i % digest.length];
        }
        return out;
    }

    private static byte[] repeat(byte[] text, int times) {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        for (int i = 0; i < times; i++) {
            out.write(text, 0, text.length);
        }
        return out.toByteArray();
    }

    private static void to64(StringBuilder out, int value, int count) {
        for (int i = 0; i < count; i++) {
            out.append(ITOA.charAt(value & 63));
            value >>>= 6;
        }
    }

    private static int three(byte[] d, int a, int b, int c) {
        return (d[a] & 255) << 16 | (d[b] & 255) << 8 | (d[c] & 255);
    }

    private static String md5(byte[] password, byte[] salt) throws Exception {
        MessageDigest hash = MessageDigest.getInstance("MD5");
        byte[] inner = hash.digest(join(password, salt, password));
        ByteArrayOutputStream message = new ByteArrayOutputStream();
        byte[] head = join(password, "$1$".getBytes(StandardCharsets.UTF_8), salt, spread(inner, password.length));
        message.write(head, 0, head.length);
        for (int left = password.length; left > 0; left >>= 1) {
            message.write((left & 1) == 1 ? 0 : password[0]);
        }
        byte[] digest = hash.digest(message.toByteArray());
        for (int step = 0; step < 1000; step++) {
            digest = hash.digest(round(step, password, salt, digest));
        }
        StringBuilder out = new StringBuilder("$1$" + new String(salt, StandardCharsets.UTF_8) + "$");
        int[][] order = {{0, 6, 12}, {1, 7, 13}, {2, 8, 14}, {3, 9, 15}, {4, 10, 5}};
        for (int[] o : order) {
            to64(out, three(digest, o[0], o[1], o[2]), 4);
        }
        to64(out, digest[11] & 255, 2);
        return out.toString();
    }

    private static byte[] round(int step, byte[] password, byte[] salt, byte[] digest) {
        boolean odd = (step & 1) == 1;
        byte[] none = new byte[0];
        return join(odd ? password : digest, step % 3 != 0 ? salt : none,
                step % 7 != 0 ? password : none, odd ? digest : password);
    }

    private static String sha(byte[] password, byte[] salt, boolean small) throws Exception {
        MessageDigest hash = MessageDigest.getInstance(small ? "SHA-256" : "SHA-512");
        byte[] other = hash.digest(join(password, salt, password));
        ByteArrayOutputStream message = new ByteArrayOutputStream();
        byte[] head = join(password, salt, spread(other, password.length));
        message.write(head, 0, head.length);
        for (int left = password.length; left > 0; left >>= 1) {
            byte[] part = (left & 1) == 1 ? other : password;
            message.write(part, 0, part.length);
        }
        byte[] digest = hash.digest(message.toByteArray());
        byte[] p = spread(hash.digest(repeat(password, password.length)), password.length);
        byte[] s = spread(hash.digest(repeat(salt, 16 + (digest[0] & 255))), salt.length);
        for (int step = 0; step < 5000; step++) {
            digest = hash.digest(round(step, p, s, digest));
        }
        StringBuilder out = new StringBuilder((small ? "$5$" : "$6$") + new String(salt, StandardCharsets.UTF_8) + "$");
        int a = 0;
        int b = small ? 10 : 21;
        int c = small ? 20 : 42;
        for (int i = 0; i < (small ? 10 : 21); i++) {
            to64(out, three(digest, a, b, c), 4);
            int before = a;
            a = (small ? c : b) + 1;
            int next = (small ? before : c) + 1;
            c = (small ? b : before) + 1;
            b = next;
        }
        if (small) {
            to64(out, (digest[31] & 255) << 8 | (digest[30] & 255), 3);
        } else {
            to64(out, digest[63] & 255, 2);
        }
        return out.toString();
    }
}
