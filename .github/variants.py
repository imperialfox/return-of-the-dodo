
import shutil,os
A="if (keep < 0.995 && keep <= ign) discard;"
B="if (vMade > 0 && aged(raw, made)) discard;"
C="float sh = nl <= 0.0 && leaf < 0.5 ? 0.0 : shadow(p, n);"
def make(n,f):
    d="/tmp/var/"+n; shutil.rmtree(d,ignore_errors=True); shutil.copytree("dist",d+"/dist")
    p=d+"/dist/shaders.js"; s=open(p).read(); t=f(s); assert s!=t,n; open(p,"w").write(t)
make("nodiscard",lambda s:s.replace(A,"").replace(B,"if (vMade > 0) aged(raw, made);"))
make("noshadow",lambda s:s.replace(C,"float sh = leaf > 0.5 ? 1.0 : nl <= 0.0 ? 0.0 : shadow(p, n);"))
make("nofrag",lambda s:s.replace("  vec3 c = lit(base, n, vP, rough, vC.a, leaf, 1.0, glint, edge);","  if (leaf > 0.5) { o = vec4(base, 1.0); return; }\n  vec3 c = lit(base, n, vP, rough, vC.a, leaf, 1.0, glint, edge);"))
make("both",lambda s:s.replace(A,"").replace(B,"if (vMade > 0) aged(raw, made);").replace(C,"float sh = leaf > 0.5 ? 1.0 : nl <= 0.0 ? 0.0 : shadow(p, n);"))

F="""float dapple(vec3 p, vec3 n) {
  vec4 q = uSunView * vec4(p + n * 0.05 + uSunDir.xyz * 0.03, 1.0);
  vec3 c = q.xyz * 0.5 + 0.5;
  if (max(abs(q.x), abs(q.y)) > 0.98 || c.z > 1.0) return 1.0;
  float a = 6.2831 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  vec2 r = vec2(cos(a), sin(a)) * (1.6 / 2048.0);
  return 0.5 * (texture(uShadow, vec3(c.xy + r, c.z - 0.0010)) + texture(uShadow, vec3(c.xy - r, c.z - 0.0010)));
}
"""
def dap(s): return s.replace("vec3 lit(vec3 base, vec3 n, vec3 p, float rough, float ao, float leaf, float rim, vec3 glint, float edge) {",F+"vec3 lit(vec3 base, vec3 n, vec3 p, float rough, float ao, float leaf, float rim, vec3 glint, float edge) {",1).replace(C,"float sh = leaf > 0.5 ? dapple(p, n) : nl <= 0.0 ? 0.0 : shadow(p, n);")
make("dapple",dap)
