export const deadSkullEffectGLSL = `
    #define PI 3.141592
    #define SKULL_MAX_STEPS 48
    #define SKULL_MAX_DIST 24.0
    #define SKULL_SURF_DIST 0.005

    float pModPolar(inout vec2 p, float repetitions) {
        float angle = 2.0 * PI / repetitions;
        float a = atan(p.y, p.x) + angle;
        float r = length(p);
        float c = floor(a / angle);
        a = mod(a, angle) - angle / 2.0;
        p = vec2(cos(a), sin(a)) * r;
        if (abs(c) >= (repetitions / 2.0)) c = abs(c);
        return c;
    }

    mat2 Rot(float a) {
        float s = sin(a), c = cos(a);
        return mat2(c, -s, s, c);
    }

    float sMin(float d1, float d2, float k) {
        float h = clamp(0.5 + 0.5 * (d2 - d1) / k, 0.0, 1.0);
        return mix(d2, d1, h) - k * h * (1.0 - h);
    }

    float sMax(float d1, float d2, float k) {
        float h = clamp(0.5 - 0.5 * (d2 + d1) / k, 0.0, 1.0);
        return mix(d2, -d1, h) + k * h * (1.0 - h);
    }

    float Sphere(vec3 p, float s) {
        return length(p) - s;
    }

    float Ellipsoid(vec3 p, vec3 r) {
        float k0 = length(p / r);
        float k1 = length(p / (r * r));
        return k0 * (k0 - 1.0) / k1;
    }

    float rBox(vec3 p, vec3 b, float r) {
        vec3 q = abs(p) - b;
        return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r;
    }

    float Capsule(vec3 p, vec3 a, vec3 b, float r) {
        vec3 pa = p - a, ba = b - a;
        float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
        return length(pa - ba * h) - r;
    }

    float HollowSphere(vec3 p, float r, float h, float t) {
        float w = sqrt(r * r - h * h);
        vec2 q = vec2(length(p.xz), p.y);
        return ((h * q.x < w * q.y) ? length(q - vec2(w, h)) : abs(length(q) - r)) - t;
    }

    vec3 GetRayDir(vec2 uv, vec3 p, vec3 l, float z) {
        vec3 f = normalize(l - p);
        vec3 r = normalize(cross(vec3(0, 1, 0), f));
        vec3 u = cross(f, r);
        vec3 c = f * z;
        vec3 i = c + uv.x * r + uv.y * u;
        return normalize(i);
    }

    int getPlayerIdForUV(vec2 uv) {
        if (uNumPlayers == 2) {
            return uv.y >= 0.5 ? 1 : 2;
        }
        if (uNumPlayers == 3) {
            if (uv.y >= 0.5) return uv.x < 0.5 ? 1 : 2;
            return 3;
        }
        if (uNumPlayers == 4) {
            if (uv.y >= 0.5) return uv.x < 0.5 ? 1 : 2;
            return uv.x < 0.5 ? 3 : 4;
        }
        if (uNumPlayers == 5) {
            if (uv.y >= 0.65) return uv.x < 0.5 ? 1 : 2;
            if (uv.y >= 0.30) return uv.x < 0.5 ? 3 : 4;
            return 5;
        }
        if (uNumPlayers == 6) {
            if (uv.y >= 0.80) return 1;
            if (uv.y >= 0.50) return uv.x < 0.5 ? 2 : 3;
            if (uv.y >= 0.20) return uv.x < 0.5 ? 4 : 5;
            return 6;
        }
        return 1;
    }

    vec4 getPlayerBounds(int playerId) {
        if (uNumPlayers == 2) {
            if (playerId == 1) return vec4(0.0, 0.5, 1.0, 1.0);
            return vec4(0.0, 0.0, 1.0, 0.5);
        }
        if (uNumPlayers == 3) {
            if (playerId == 1) return vec4(0.0, 0.5, 0.5, 1.0);
            if (playerId == 2) return vec4(0.5, 0.5, 1.0, 1.0);
            return vec4(0.0, 0.0, 1.0, 0.5);
        }
        if (uNumPlayers == 4) {
            if (playerId == 1) return vec4(0.0, 0.5, 0.5, 1.0);
            if (playerId == 2) return vec4(0.5, 0.5, 1.0, 1.0);
            if (playerId == 3) return vec4(0.0, 0.0, 0.5, 0.5);
            return vec4(0.5, 0.0, 1.0, 0.5);
        }
        if (uNumPlayers == 5) {
            if (playerId == 1) return vec4(0.0, 0.65, 0.5, 1.0);
            if (playerId == 2) return vec4(0.5, 0.65, 1.0, 1.0);
            if (playerId == 3) return vec4(0.0, 0.30, 0.5, 0.65);
            if (playerId == 4) return vec4(0.5, 0.30, 1.0, 0.65);
            return vec4(0.0, 0.0, 1.0, 0.30);
        }
        if (uNumPlayers == 6) {
            if (playerId == 1) return vec4(0.0, 0.80, 1.0, 1.0);
            if (playerId == 2) return vec4(0.0, 0.50, 0.5, 0.80);
            if (playerId == 3) return vec4(0.5, 0.50, 1.0, 0.80);
            if (playerId == 4) return vec4(0.0, 0.20, 0.5, 0.50);
            if (playerId == 5) return vec4(0.5, 0.20, 1.0, 0.50);
            return vec4(0.0, 0.0, 1.0, 0.20);
        }
        return vec4(0.0, 0.0, 1.0, 1.0);
    }

    float getDeadFlag(int playerId) {
        if (playerId == 1) return uDeadFlags[0];
        if (playerId == 2) return uDeadFlags[1];
        if (playerId == 3) return uDeadFlags[2];
        if (playerId == 4) return uDeadFlags[3];
        if (playerId == 5) return uDeadFlags[4];
        if (playerId == 6) return uDeadFlags[5];
        return 0.0;
    }

    float getPlayerRotationRad(int playerId) {
        if (uNumPlayers == 2) {
            if (playerId == 1) return 3.14159265;
            return 0.0;
        }
        if (uNumPlayers == 3) {
            if (playerId == 1) return -1.57079633;
            if (playerId == 2) return 1.57079633;
            return 0.0;
        }
        if (uNumPlayers == 4) {
            if (playerId == 1) return -1.57079633;
            if (playerId == 2) return 1.57079633;
            if (playerId == 3) return -1.57079633;
            return 1.57079633;
        }
        if (uNumPlayers == 5) {
            if (playerId == 1) return -1.57079633;
            if (playerId == 2) return 1.57079633;
            if (playerId == 3) return -1.57079633;
            if (playerId == 4) return 1.57079633;
            return 0.0;
        }
        if (uNumPlayers == 6) {
            if (playerId == 1) return 3.14159265;
            if (playerId == 2) return -1.57079633;
            if (playerId == 3) return 1.57079633;
            if (playerId == 4) return -1.57079633;
            if (playerId == 5) return 1.57079633;
            return 0.0;
        }
        return 0.0;
    }

    float skullTime(float time) {
        float tt = 3.0 + time * 0.5;
        return tt + sin(time * 0.5) * 0.3;
    }

    vec3 Transform(vec3 p, float tt) {
        p.y -= 0.4;
        p.y += sin(tt + 1.6) * 0.3;
        p.z += sin(tt * 0.9 - 1.6) * 0.6 - 0.3;
        p.yz *= Rot(sin(-tt + 1.0) * 0.3);
        p.xy *= Rot(cos(-tt * 0.7 + 4.0) * 0.4);
        p.xz *= Rot(sin(tt * 0.5) * cos(tt * 0.3 + 1.0));
        return p;
    }

    vec2 mapSkull(vec3 p, float time) {
        float tt = skullTime(time);
        mat2 ani = Rot(sin(tt - 1.7) * 0.2 - 0.1);
        vec3 p_skull = Transform(p, tt);

        vec3 p_head = p_skull;
        float d = Ellipsoid(p_head, vec3(0.9, 1.1, 1.2));
        float p_cutb = p_head.y + 0.7 + sin(p_head.x + sin(cos(p_head.z * 1.4)) * 21.0) * 0.02;
        p_cutb = sMin(p_cutb, Ellipsoid(p_head - vec3(0, -0.3, -0.2), vec3(0.7)), 0.05);
        p_cutb = sMin(p_cutb, Ellipsoid(p_head - vec3(0, -0.24, 0.5), vec3(0.51)), 0.1);
        d = sMax(p_cutb, d, 0.05);
        float p_cutf = -p_head.z + 1.1;
        d = sMax(p_cutf, d, 0.2);
        float cuts_temple = Capsule(vec3(-abs(p_head.x), p_head.yz), vec3(-1.0, -1.0, 0.8), vec3(-1.8, 3.0, 0.0), 0.5);
        d = sMax(cuts_temple, d, 0.3);
        float bcut_temple = Capsule(p_head, vec3(-2.0, -1.1, 0.6), vec3(2.0, -1.1, 0.6), 0.6);
        d = sMax(bcut_temple, d, 0.3);

        vec3 p_jaw = p_skull - vec3(0, 0.36, 0.1);
        p_jaw.yz *= Rot(PI);
        p_jaw.y -= sin(p_jaw.x * 37.0) * 0.007 - cos(p_jaw.z * 59.0) * 0.001;
        p_jaw.z *= 0.9;
        float ujaw = HollowSphere(p_jaw + vec3(0, -0.95, 0.5), 0.38, 0.02, 0.05);
        float p_cutB = p_skull.z - 0.6;
        ujaw = sMax(p_cutB, ujaw, 0.05);
        vec3 p_jawsc = vec3(abs(p_skull.x), p_skull.yz);
        p_jawsc.xy *= Rot(-1.0);
        p_jawsc.yz *= Rot(-0.4);
        p_jawsc.y += 0.3;
        ujaw = sMax(p_jawsc.y, ujaw, 0.04);
        d = sMin(ujaw, d, 0.1);
        d -= sin(10.0 * p_skull.x) * sin(8.0 * p_skull.y) * sin(6.0 * p_skull.z) * 0.03;

        vec3 p_eyesur = p_skull - vec3(0, 0.3, 0);
        float eyesur = Ellipsoid(vec3(abs(p_eyesur.x), p_eyesur.yz) + vec3(-0.34, 0.5, -0.87), vec3(0.25, 0.3, 0.2));
        eyesur += sin(12.0 * p_skull.x) * sin(11.0 * p_skull.y) * sin(13.0 * p_skull.z) * 0.02;
        d = sMin(eyesur, d, 0.1);

        vec3 p_zyg = vec3(abs(p_skull.x), p_skull.yz);
        p_zyg.x += sin(p_zyg.z * 4.0 + PI) * 0.08;
        p_zyg.y += cos(p_zyg.z * 9.0) * 0.03;
        float zyg = Capsule(p_zyg, vec3(0.5, -0.3, 0.8), vec3(0.75, -0.3, 0.1), (p_zyg.z) * 0.1);
        d = sMin(d, zyg, 0.06);

        vec3 p_nbone = p_skull;
        p_nbone.yz *= Rot(-2.2);
        float nbone = HollowSphere(p_nbone + vec3(0, -1.0, 0.4), 0.1, 0.08, 0.04);
        d = sMin(d, nbone, 0.05);

        vec3 p_nose = p_skull;
        p_nose.xy *= Rot(0.25);
        float nose = Ellipsoid(p_nose - vec3(0.04, -0.35, 1.0), vec3(0.03, 0.1, 0.8));
        p_nose.xy *= Rot(-0.4);
        nose = sMin(nose, Ellipsoid(p_nose - vec3(0.02, -0.36, 1.0), vec3(0.04, 0.1, 0.8)), 0.1);
        d = sMax(nose, d, 0.06);
        d = sMax(Ellipsoid(p_nose + vec3(0.0, 0.3, -0.4), vec3(0.1, 0.1, 0.6)), d, 0.1);

        vec3 pN = p_skull;
        pN.z -= 0.5;
        pN.y += 0.4;
        pN.yz *= ani;
        pN.z += 0.5;
        pN.y -= 0.4;
        pN -= sin(pN.y * 15.0) * 0.01 - cos(pN.z * 39.0) * 0.002;

        vec3 p_ljaw = pN;
        p_ljaw.y *= 0.8;
        p_ljaw.z -= sin(pN.y * 26.0) * 0.008;
        p_ljaw.y -= cos(pN.x * 15.0 + sin(pN.y * 7.0) * 2.0) * 0.01;
        float ljaw = HollowSphere(p_ljaw + vec3(0, 0.77, -0.74), 0.38, 0.03, 0.04);
        ljaw = sMax(p_ljaw.z - 0.65, ljaw, 0.1);

        vec3 p_maB = vec3(abs(pN.x), pN.yz);
        p_maB.yz *= Rot(-1.3);
        p_maB.xz *= Rot(-0.34);
        p_maB.xy *= Rot(-0.39);
        p_maB -= vec3(0.85, 0.0, 0.63);
        ljaw = sMin(ljaw, rBox(p_maB, vec3(0.0, smoothstep(0.0, 6.0, abs(-p_maB.z) + 0.9), 0.45), 0.04), 0.17);
        ljaw = sMax(Ellipsoid(p_maB - vec3(0.0, 0.0, -0.55), vec3(0.5, 0.15, 0.26)), ljaw, 0.04);
        p_ljaw -= sin(p_ljaw.y * 22.0) * 0.001 - cos(p_ljaw.z * 19.0) * 0.006;
        ljaw = sMax(p_ljaw.y + 0.93, ljaw, 0.02);
        d = sMin(ljaw, d, 0.002);

        vec3 p_eyeH = p_skull;
        p_eyeH += sin(p_eyeH.x * 29.0 + cos(p_eyeH.y * 32.0)) * 0.005;
        float eyes = Ellipsoid(vec3(abs(p_eyeH.x), p_eyeH.y - 0.4, p_eyeH.z) + vec3(-0.29, 0.49, -1.1), vec3(0.21, 0.25, 0.25));
        float eyeH = sMin(eyes, Sphere(vec3(abs(p_skull.x), p_skull.yz) - vec3(0.25, 0.0, 0.7), 0.35), 0.05);
        eyeH = sMax(-p_eyeH.y, eyeH, 0.2);
        d = sMax(eyeH, d, 0.05);

        vec3 p_eye = p_skull;
        p_eye.x = abs(p_eye.x);
        p_eye.y -= 0.4;
        p_eye += vec3(-0.29, 0.57, -0.9);
        eyes = Ellipsoid(p_eye, vec3(0.2));

        vec3 p_tooth = p_skull;
        p_tooth -= vec3(0, -0.77, 0.7);
        p_tooth *= vec3(1.2, 1.0, 1.0);
        pModPolar(p_tooth.xz, 32.0);
        float teeth = Ellipsoid(p_tooth - vec3(0.43, 0.0, 0.0), vec3(0.03, 0.15, 0.045));
        teeth = max(teeth, -p_skull.y - 0.73 + sin(p_skull.x * 32.0) * 0.006);
        teeth = max(teeth, -p_skull.z + 0.7);
        teeth = sMax(Sphere(p_skull - vec3(0.02, -0.88, 0.98), 0.23), teeth, 0.01);
        d = min(d, teeth);

        vec3 p_ltooth = pN;
        p_ltooth -= vec3(0, -0.77, 0.7);
        p_ltooth *= vec3(1.2, 1.0, 1.0);
        pModPolar(p_ltooth.xz, 32.0);
        float lteeth = Ellipsoid(p_ltooth - vec3(0.42, 0.0, 0.0), vec3(0.03, 0.15, 0.045));
        lteeth = max(lteeth, pN.y + 0.79 + sin(p_skull.x * 29.0) * 0.004);
        lteeth = max(lteeth, -pN.z + 0.7);
        lteeth = sMax(Sphere(pN - vec3(0.005, -0.87, 0.89), 0.24), lteeth, 0.02);
        d = min(d, lteeth);

        vec2 res = vec2(d, 0.0);
        if (eyes < d) res = vec2(eyes, 1.0);
        return res;
    }

    vec2 RMSkull(vec3 ro, vec3 rd, float time) {
        float t = 0.0;
        float mat = 0.0;
        for (int i = 0; i < SKULL_MAX_STEPS; i++) {
            vec3 p = ro + rd * t;
            vec2 m = mapSkull(p, time);
            float d = m.x;
            mat = m.y;
            t += d;
            if (t > SKULL_MAX_DIST || abs(d) < SKULL_SURF_DIST) break;
        }
        return vec2(t, mat);
    }

    vec3 calcNormalSkull(vec3 p, float time) {
        vec3 n = vec3(0.0);
        for (int i = 0; i < 4; i++) {
            vec3 e = 0.5773 * (2.0 * vec3(float(((i + 3) >> 1) & 1), float((i >> 1) & 1), float(i & 1)) - 1.0);
            n += e * mapSkull(p + 0.001 * e, time).x;
        }
        return normalize(n);
    }

    vec4 renderDullSkull(vec2 localUV, float time) {
        vec3 ro = vec3(0.0, 0.0, 4.0);
        vec3 rd = GetRayDir(localUV, ro, vec3(0.0, 0.0, 0.0), 1.0);

        vec2 rm = RMSkull(ro, rd, time);
        float d = rm.x;
        float mat = rm.y;

        if (d >= SKULL_MAX_DIST) return vec4(0.0);

        vec3 p = ro + rd * d;
        vec3 n = calcNormalSkull(p, time);
        float fresnel = pow(1.0 + dot(rd, n), 2.0);
        float lit = clamp(dot(n, normalize(vec3(0.25, 0.65, 0.45))) * 0.5 + 0.5, 0.0, 1.0);
        vec3 col = vec3(0.05) + vec3(fresnel) * 0.95 + vec3(lit) * 0.20;
        if (mat > 0.5) col += vec3(0.65);
        col = pow(clamp(col, 0.0, 1.0), vec3(0.4545));

        return vec4(col, 1.0);
    }

    vec3 applyDeadSkullEffect(vec3 color, vec2 uv, float time) {
        int playerId = getPlayerIdForUV(uv);
        float deadFlag = getDeadFlag(playerId);
        if (deadFlag <= 0.5) return color;

        vec4 bounds = getPlayerBounds(playerId);
        vec2 tileSize = bounds.zw - bounds.xy;
        vec2 tileUV = (uv - bounds.xy) / tileSize;
        tileUV = clamp(tileUV, 0.0, 1.0);

        float tileAspect = (tileSize.x * uResolution.x) / (tileSize.y * uResolution.y);
        float rotationRad = getPlayerRotationRad(playerId);

        vec2 p = tileUV - 0.5;
        p.x *= tileAspect;
        p *= Rot(rotationRad);
        p.y *= -1.0;
        vec2 localUV = p * 1.7;

        vec4 skull = renderDullSkull(localUV, time);
        float vignette = 1.0 - smoothstep(0.30, 0.85, length((tileUV - 0.5) * vec2(1.0, 1.2)));
        color = mix(color, color * 0.06, 0.76 * vignette);
        color = mix(color, skull.rgb, skull.a);

        return color;
    }
`;
