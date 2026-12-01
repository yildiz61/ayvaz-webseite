import{Bn as e,Mn as t,Ot as n,dt as r,ft as i,kn as a,m as o,u as s,y as c,zn as l}from"./three.core-DYNFR_ib.js";var u,d;function f(e,t=256){let n=document.createElement(`canvas`);n.width=n.height=t;let r=n.getContext(`2d`),i=r.createRadialGradient(t/2,t/2,0,t/2,t/2,t/2);for(let[t,n]of e)i.addColorStop(t,n);r.fillStyle=i,r.fillRect(0,0,t,t);let o=new s(n);return o.colorSpace=a,o}function p(){return u??(u=f([[0,`rgba(255,255,255,1)`],[.12,`rgba(255,255,255,0.85)`],[.3,`rgba(255,255,255,0.28)`],[.6,`rgba(255,255,255,0.06)`],[1,`rgba(255,255,255,0)`]])),u}function m(){return d??(d=f([[0,`rgba(0,0,0,0.9)`],[.45,`rgba(0,0,0,0.55)`],[1,`rgba(0,0,0,0)`]])),d}function h(t,n,r=1){let i=new l(new e({map:p(),color:t,transparent:!0,opacity:r,blending:2,depthWrite:!1,toneMapped:!1}));return i.scale.setScalar(n),i}function g(e,t,a,o=`#ffffff`){let s=new i({map:e===`shadow`?m():p(),color:e===`shadow`?`#000000`:o,transparent:!0,depthWrite:!1,blending:e===`shadow`?1:2,toneMapped:!1,opacity:e===`shadow`?.75:.5}),c=new r(new n(t,a),s);return c.rotation.x=-Math.PI/2,c.renderOrder=e===`shadow`?-1:2,c}function _(e,n,i){let a=new c(n*.06,n,e,64,24,!0);a.translate(0,-e/2,0),a.rotateX(-Math.PI/2);let s=new t({uniforms:{uColor:{value:new o(i)},uIntensity:{value:0},uLength:{value:e}},vertexShader:`
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      varying float vDist;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewPos = mv.xyz;
        vNormalV = normalize(normalMatrix * normal);
        vDist = position.z;
        gl_Position = projectionMatrix * mv;
      }
    `,fragmentShader:`
      uniform vec3 uColor;
      uniform float uIntensity;
      uniform float uLength;
      varying vec3 vNormalV;
      varying vec3 vViewPos;
      varying float vDist;
      void main() {
        float along = clamp(vDist / uLength, 0.0, 1.0);
        float falloff = pow(1.0 - along, 2.2);
        float edge = abs(dot(normalize(-vViewPos), normalize(vNormalV)));
        float soft = pow(edge, 1.6);
        float a = uIntensity * falloff * soft;
        gl_FragColor = vec4(uColor * a, a);
      }
    `,transparent:!0,depthWrite:!1,side:2,blending:2,toneMapped:!1}),l=new r(a,s);return l.renderOrder=3,l}export{g as n,h as r,_ as t};