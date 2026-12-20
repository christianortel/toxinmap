import {
  CanvasTexture,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Texture,
  TextureLoader,
  Vector2,
  Vector4,
  WebGLRenderer,
} from "three";
import { ImageryTiles } from "./imagery-tiles";
import { rad, unproject, type Frame } from "./atlas-projection";

const fragmentShader = `
uniform vec2 center;
uniform vec4 eye, tileBox;
uniform float radius, night, cloudsOn, usOn, detailed, cloudStrength;
uniform sampler2D worldMap, usMap, lightsMap, cloudMap, tiles;
const float PI = 3.14159265359;
void main(){
  vec2 p = (gl_FragCoord.xy - center) / radius;
  float rr = dot(p,p);
  float dist = sqrt(rr);
  float rimLight = clamp(.61 + dot(p,vec2(-.29,.46)), .1, 1.);
  if(rr > 1.) {
    float d = dist - 1.;
    float glow = (.68 * exp(-d * 187.) + .24 * exp(-d * 43.) + .11 * exp(-d * 9.)) * rimLight;
    gl_FragColor = vec4(.20,.58,1.,glow);
    return;
  }
  float D = eye.w;
  float lens = sqrt(D*D-1.);
  float t = lens * (D-sqrt(1.-rr)) / (lens*lens + rr);
  vec3 n = vec3(t*p, D - lens*t);
  float lon = atan(n.x, eye.z*n.z-eye.y*n.y) + eye.x;
  float lat = asin(clamp(eye.z*n.y+eye.y*n.z,-1.,1.));
  vec2 uv = vec2(fract(.5+lon/(2.*PI)), .5+lat/PI);
  vec3 day = texture2D(worldMap,uv).rgb;
  vec2 local = (uv * vec2(360.,180.) - vec2(44.,102.))/vec2(72.,48.);
  vec2 edge = min(local,1.-local);
  if(min(edge.x,edge.y)>0. && usOn>.5)
    day = mix(day,texture2D(usMap,local).rgb,smoothstep(.0,.045,min(edge.x,edge.y)));
  float water = smoothstep(-.015,.06,day.b-day.r);
  day = mix(day*vec3(.91,1.02,1.10)+vec3(.018,.027,.041),day*vec3(.38,.76,1.01)+vec3(.008,.026,.05),water);
  vec3 cities = texture2D(lightsMap,uv).rgb;
  float relief = dot(day,vec3(.32,.58,.10));
  vec3 terrain = vec3(.65,.88,1.02)*relief + vec3(.008,.026,.052);
  vec3 ocean = vec3(.007,.027,.057)+vec3(.085,.19,.32)*day.b;
  float light = clamp(.87 + dot(p,vec2(-.35,.43)) - .31*rr,.12,1.09);
  float broad = smoothstep(.19,1.,cloudStrength);
  vec3 surface = mix(day, mix(mix(terrain,day,.18),ocean,water),broad)*light;
  surface = mix(surface,(cities*vec3(.7,.88,1.04)+terrain*.17)*light,night);
  if(detailed>.5 && night<.5){
    float v = .5 - log(tan(PI*.25+lat*.5))/(2.*PI);
    vec2 tileUv = (vec2(uv.x,v)-tileBox.xy)/tileBox.zw;
    if(min(tileUv.x,tileUv.y)>0. && max(tileUv.x,tileUv.y)<1.){
      vec4 tile = texture2D(tiles,tileUv);
      surface = mix(surface,tile.rgb*.84,tile.a);
    }
  }
  if(cloudsOn>.5){
    float cloud = texture2D(cloudMap,uv).r;
    surface = mix(surface,vec3(.78,.87,1.)*light,pow(cloud,1.55) * (.075+1.*rr*rr)*cloudStrength*(1.-.75*night));
  }
  float fresnel = pow(rr,5.);
  surface = mix(surface,vec3(.075,.33,.64),.59*fresnel*rimLight);
  surface += (vec3(.052,.17,.27)*pow(rr,16.) + vec3(.51,.76,.90)*pow(rr,73.)) * rimLight;
  gl_FragColor = vec4(surface,1.);
}`;

export function createSurface(canvas: HTMLCanvasElement, repaint: () => void) {
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: false,
    powerPreference: "low-power",
  });
  if (!gl) return softwareSurface(canvas, repaint);
  const renderer = new WebGLRenderer({ canvas, context: gl, alpha: true });
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 2);
  const scene = new Scene();
  let disposed = false;
  const assets = new TextureLoader();
  function load(path: string, loaded?: () => void) {
    const texture = assets.load("/textures/" + path, () => {
      if (disposed) return;
      loaded?.();
      repaint();
    });
    return texture;
  }
  const usOn = { value: 0 },
    cloudsOn = { value: 0 };
  const worldMap = load("atlas-world.jpg");
  const usMap = load("atlas-usa.jpg", () => {
    usOn.value = 1;
  });
  const cloudMap = load("atlas-clouds.jpg", () => {
    cloudsOn.value = 1;
  });
  const lightsMap = load("earth-night.jpg");
  const empty = new Texture();
  let localTexture: CanvasTexture | undefined;
  const u = {
    worldMap: { value: worldMap },
    usMap: { value: usMap },
    cloudMap: { value: cloudMap },
    lightsMap: { value: lightsMap },
    tiles: { value: empty },
    tileBox: { value: new Vector4() },
    detailed: { value: 0 },
    center: { value: new Vector2() },
    radius: { value: 0 },
    eye: { value: new Vector4() },
    night: { value: 0 },
    usOn,
    cloudsOn,
    cloudStrength: { value: 1 },
  };
  const geometry = new PlaneGeometry(2, 2);
  const material = new ShaderMaterial({
    vertexShader: "void main(){ gl_Position=vec4(position.xy,0.,1.); }",
    fragmentShader,
    uniforms: u,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  scene.add(new Mesh(geometry, material));
  const tiles = new ImageryTiles((mosaic) => {
    if (disposed) return;
    if (localTexture && localTexture.image !== mosaic?.canvas) {
      localTexture.dispose();
      localTexture = undefined;
    }
    if (mosaic) {
      localTexture ??= new CanvasTexture(mosaic.canvas);
      localTexture.flipY = false;
      localTexture.needsUpdate = true;
      u.tileBox.value.set(
        mosaic.west,
        mosaic.north,
        mosaic.spanX,
        mosaic.spanY,
      );
    }
    u.tiles.value = localTexture ?? empty;
    u.detailed.value = mosaic ? 1 : 0;
    repaint();
  });
  return {
    render(f: Frame, night: boolean) {
      const pixel = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.round(f.width * pixel),
        height = Math.round(f.height * pixel);
      if (canvas.width !== width || canvas.height !== height)
        renderer.setSize(width, height, false);
      u.center.value.set(f.cx * pixel, (f.height - f.cy) * pixel);
      u.radius.value = f.radius * pixel;
      u.eye.value.set(f.lng * rad, f.sin, f.cos, f.distance);
      u.night.value = night ? 1 : 0;
      u.cloudStrength.value = Math.min(1, 1 / f.zoom);
      tiles.update(f.lng, f.lat, night ? 0 : f.scale, f.width, f.height);
      renderer.render(scene, camera);
    },
    dispose() {
      disposed = true;
      tiles.dispose();
      [
        worldMap,
        usMap,
        cloudMap,
        lightsMap,
        localTexture,
        empty,
        geometry,
        material,
        renderer,
      ].forEach((o) => o?.dispose());
    },
  };
}

// On machines without WebGL, inverse-project the same globe and leave all
// picking, search, rotation and record controls available.
function softwareSurface(canvas: HTMLCanvasElement, repaint: () => void) {
  const ctx = canvas.getContext("2d")!;
  let disposed = false;
  const maps: ImageData[] = [];
  ["atlas-world.jpg", "earth-night.jpg"].forEach((src, i) => {
    const image = new Image();
    image.onload = () => {
      if (disposed) return;
      const tile = document.createElement("canvas");
      tile.width = image.width;
      tile.height = image.height;
      const buffer = tile.getContext("2d")!;
      buffer.drawImage(image, 0, 0);
      maps[i] = buffer.getImageData(0, 0, image.width, image.height);
      repaint();
    };
    image.src = "/textures/" + src;
  });
  return {
    render(f: Frame, night: boolean) {
      const map = maps[Number(night)];
      if (!map) return;
      const ratio = Math.min(1, 900 / f.width);
      const w = (canvas.width = Math.round(f.width * ratio)),
        h = (canvas.height = Math.round(f.height * ratio));
      const image = ctx.createImageData(w, h);
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const location = unproject(f, x / ratio, y / ratio);
          if (!location) continue;
          const i = (y * w + x) * 4;
          const j =
            (Math.min(
              map.height - 1,
              Math.floor(((90 - location.lat) / 180) * map.height),
            ) *
              map.width +
              Math.floor(((location.lng + 180) / 360) * map.width)) *
            4;
          const edge = Math.pow(
            ((x / ratio - f.cx) ** 2 + (y / ratio - f.cy) ** 2) / f.radius ** 2,
            8,
          );
          image.data[i] = map.data[j] * 0.88 + edge * 36;
          image.data[i + 1] = map.data[j + 1] + edge * 97;
          image.data[i + 2] = map.data[j + 2] + 11 + edge * 185;
          image.data[i + 3] = 255;
        }
      ctx.putImageData(image, 0, 0);
    },
    dispose() {
      disposed = true;
    },
  };
}
