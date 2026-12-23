import { QUESTIONS } from '@/lib/route';

/**
 * One crowd of points, five shapes.
 *
 * Every point knows its place in each shape. `uFrom` and `uP` say which two
 * shapes it is between and how far along the journey is.
 */
export const VERTEX = `#version 300 es
#define QUESTIONS ${QUESTIONS}
precision highp float;
precision highp int;
precision highp sampler2D;

in vec3 aKnight; in vec3 aNormal; in vec2 aCell; in vec4 aSeed; in vec4 aGraph;

uniform sampler2D uBoard;   // the board as it stands, one texel per point
uniform sampler2D uLand;    // height, normal.x, normal.z, slope
uniform sampler2D uPhoto;   // satellite colour, dams in alpha
uniform int uFrom;
uniform float uP, uIn, uT, uDpr, uKeep;
uniform vec2 uRes, uM;
uniform vec4 uK;            // knight: centre x, y, scale, point size
uniform vec2 uKTurn;
uniform vec4 uB;            // board: left, top, width, cell
uniform vec4 uL;            // land: centre x, y, scale, point size
uniform vec2 uLTurn;
uniform vec4 uPool;         // x, y, radius, water level
uniform vec2 uPoolState;    // 0 none, 1 accepted, 2 rejected; seconds since
uniform vec3 uHover;        // x, y, how visible
uniform sampler2D uRouteA;  // one texel per question: x, y, answered right
uniform sampler2D uRouteB;
uniform vec2 uRoute;        // progress from A to B, dot size
uniform vec4 uG;            // graph: left, top, pixels per unit, point size
uniform vec4 uGLit;         // the judgment picked and its three matches
uniform float uTide;        // top edge of the colour coming up, in pixels

out vec3 vC; out float vSq;

struct Place { vec2 at; float z; float size; float square; vec3 color; float turn; };

float ease(float x){ return x*x*x*(x*(x*6.-15.)+10.); }
mat3 turnY(float a){ float c=cos(a), s=sin(a); return mat3(c,0.,-s, 0.,1.,0., s,0.,c); }
mat3 turnX(float a){ float c=cos(a), s=sin(a); return mat3(1.,0.,0., 0.,c,s, 0.,-s,c); }

Place knightAt(float leaving){
  mat3 r=turnX(uKTurn.y)*turnY(uKTurn.x);
  vec3 p=r*(aKnight-vec3(0.,.47,0.)), n=r*aNormal;
  float s=3.2/(3.2-p.z);
  vec2 k=uK.xy+vec2(p.x,-p.y)*uK.z*s;

  // Light from the upper left, with a thin rim behind.
  float key=max(0.,dot(n,normalize(vec3(-.52,.62,.60)))), rim=pow(1.-clamp(n.z,0.,1.),3.)*max(0.,n.x);
  float b=clamp(.05+key*.92+rim*.34,0.,1.);
  vec3 lit=mix(vec3(.165,.285,.790),vec3(.965,.975,1.),pow(b,1.2));
  lit=mix(lit,vec3(1.,.76,.28)*(.55+.55*b),aSeed.w);

  // A little dust leaves the mane even at rest.
  float loose=step(.955,aSeed.y)*smoothstep(-.02,.16,aKnight.x)*(1.-leaving), ph=fract(uT*.055*(.6+aSeed.z)+aSeed.x*7.);
  k+=loose*uK.z*vec2(ph*(.18+.42*aSeed.z), -ph*(.05+.16*aSeed.x)+.02*sin(ph*9.+aSeed.x*20.));

  // The pointer pushes points aside.
  vec2 d=k-uM; float q=exp(-dot(d,d)/(2.*uK.z*uK.z*.0085)); k+=normalize(d+.001)*q*uK.z*.075*(1.-leaving);

  // On arrival the crowd fades up as a soft cloud, with no edges to see, and gathers.
  float turn=clamp(.40-aKnight.x*.62-(aKnight.y-.5)*.55+(aSeed.x-.5)*.30,0.,1.);
  float inn=ease(clamp(uIn*1.6-turn*.6,0.,1.));
  vec2 cloud=sqrt(-2.*log(max(aSeed.y,.001)))*vec2(cos(6.2832*aSeed.x),sin(6.2832*aSeed.x));
  k=mix(uK.xy+cloud*.2*uK.z,k,inn);

  float face=smoothstep(-.06,.22,n.z);
  float size=uK.w*s*(.72+.56*aSeed.z)*mix(face,1.,smoothstep(0.,.10,leaving))*mix(1.,1.-ph,loose)*mix(smoothstep(0.,.35,uIn)*.6,1.,inn);
  return Place(k, -p.z*.8, size, 0., lit, turn);
}

Place boardAt(){
  return Place(uB.xy+aCell*uB.z, 0., uB.w, 1., texture(uBoard,aCell).rgb, clamp(aCell.y*.75+aCell.x*.12+aSeed.x*.16,0.,1.));
}

Place landAt(){
  vec4 L=texture(uLand,aCell); vec4 photo=texture(uPhoto,aCell);
  vec3 n=vec3(L.y,sqrt(max(0.,1.-L.y*L.y-L.z*L.z)),L.z), p=vec3(aCell.x-.5,L.x,aCell.y-.5);
  float sun=max(0.,dot(n,normalize(vec3(-.55,.62,-.45))));
  vec3 c=pow(photo.rgb,vec3(.86))*(.34+1.02*sun);
  vec3 blue=vec3(.33,.70,1.), coral=vec3(1.,.42,.28);
  c=mix(c,blue*(.92+.10*sin(uT*1.6+aCell.x*70.+aCell.y*40.)),photo.a);

  // The edge of the map crumbles away.
  float rim=min(min(aCell.x,1.-aCell.x),min(aCell.y,1.-aCell.y));
  float off=(1.-smoothstep(0.,.07,rim))*smoothstep(.45,1.,aSeed.y);
  p.y-=off*(.02+.16*aSeed.z); p.xz+=(aCell-.5)*off*.12*aSeed.x; c*=1.-off*.45;

  // Water a visitor drops, and what the rule makes of it.
  float size=1.;
  if(uPoolState.x>.5){
    float r=distance(aCell,uPool.xy)/uPool.z, t=uPoolState.y;
    float wet=step(r,1.)*smoothstep(0.,.12,t*1.5-r*.5);
    float steep=step(2.5,L.w);
    if(uPoolState.x<1.5){
      p.y=mix(p.y,uPool.w,wet);
      c=mix(c,mix(blue,vec3(.80,.93,1.),.55*max(0.,sin(r*13.-t*6.))*exp(-t*.55)),wet);
      size+=wet*.25;
    } else {
      float go=clamp((t-.85-aSeed.x*.5)/1.7,0.,1.), up=sin(3.14159*go);
      vec2 down=normalize(n.xz+vec2(.0001));
      p.y+=up*(.05+.20*aSeed.y*aSeed.y)*steep*wet;
      p.xz+=down*up*(.03+.13*aSeed.z)*steep*wet;
      vec3 w=mix(blue,coral,steep*smoothstep(.45,.80,t));
      c=mix(c,w,wet*(1.-smoothstep(.72,1.,go))*mix(1.-smoothstep(1.4,2.2,t),1.,steep));
      size+=wet*up*.6;
    }
  }
  float h=distance(aCell,uHover.xy)/uPool.z;
  c=mix(c,vec3(1.),uHover.z*(.22*step(h,1.)+.75*smoothstep(.16,0.,abs(h-1.))));

  vec3 q=turnX(uLTurn.y)*turnY(uLTurn.x)*(p-vec3(0.,.04,0.));
  float s=2.6/(2.6-q.z);
  return Place(uL.xy+vec2(q.x,-q.y)*uL.z*s, -q.z*.9, uL.w*s*size, .35, c, clamp(aCell.x*.62+(1.-aCell.y)*.12+aSeed.x*.26,0.,1.));
}

const vec3 INK=vec3(.043,.078,.216);

// Every question is a dot made of a couple of dozen points.
Place routeAt(){
  int q=gl_VertexID%QUESTIONS; ivec2 k=ivec2(q&63,q>>6);
  vec3 a=texelFetch(uRouteA,k,0).xyz, b=texelFetch(uRouteB,k,0).xyz;
  float order=fract(float(q)*.618034), far=distance(a.xy,b.xy);
  float l=clamp((uRoute.x*1.5-order*.5-aSeed.x*.08)/.92,0.,1.), e=ease(l), air=sin(3.14159*l)*min(1.,far/60.);
  vec2 at=mix(a.xy,b.xy,e), way=(b.xy-a.xy)/max(far,1.);
  at+=air*(vec2(-way.y,way.x)*(aSeed.z-.5)*far*.34+(aSeed.xy-.5)*34.);
  float right=mix(a.z,b.z,smoothstep(.3,.7,l));
  return Place(at, 0., mix(uRoute.y/uKeep,min(uRoute.y,2.4),air), 0., mix(vec3(1.),INK,right), clamp(1.-at.y/uRes.y+aSeed.x*.2-.1,0.,1.));
}

Place graphAt(){
  int kind=int(floor(aGraph.w/256.)); float id=mod(aGraph.w,256.);
  vec3 c=kind==0?vec3(.725,.78,.953):kind==1?vec3(.396,.525,.91):kind==2?vec3(.105,.239,.733):INK;
  if(kind==1 && any(equal(vec4(id),uGLit))) c=vec3(1.,.76,.28);
  return Place(uG.xy+aGraph.xy*uG.z, 0., uG.w*aGraph.z, 0., c, clamp(aGraph.x/680.*.7+aSeed.x*.3,0.,1.));
}

Place placeAt(int i, float leaving){
  if(i==0) return knightAt(leaving);
  if(i==1) return boardAt();
  if(i==2) return landAt();
  if(i==3) return routeAt();
  return graphAt();
}

void main(){
  Place A=placeAt(uFrom,0.);
  float l=clamp((uP-A.turn*.56)/.44,0.,1.);
  if(uFrom==0 && l>0.) A=knightAt(l);
  vec2 at=A.at; float z=A.z, size=A.size, square=A.square; vec3 c=A.color;

  if(l>0.){
    Place B=placeAt(uFrom+1,0.);
    float e=ease(l), air=sin(3.14159*l), scale=min(uRes.y,uRes.x*1.1);
    at=mix(A.at,B.at,e);
    float a=6.2832*aSeed.x+l*2.6+(uFrom==0?aKnight.y:aCell.y)*4.;
    at+=air*scale*(.05+.17*aSeed.y*aSeed.y)*vec2(cos(a),sin(a));
    vec2 drift=uFrom==0?vec2(.17,-.13):uFrom==1?vec2(-.05,-.20):vec2(.04,-.12);
    at+=air*scale*drift*(.35+aSeed.z);
    float mid=min(min(A.size,B.size)*1.1,3.2);
    size=mix(mix(A.size,mid,smoothstep(0.,.18,l)),B.size,smoothstep(.80,1.,l));
    square=mix(A.square*(1.-smoothstep(0.,.14,l)),B.square,smoothstep(.86,1.,l));
    c=mix(A.color,B.color,smoothstep(.30,.95,l));
    z=mix(A.z,B.z,e);
    // On its way over the amber, a point has to be dark enough to see.
    if(uFrom==2) c=mix(c,mix(INK,B.color,smoothstep(.75,1.,l)),smoothstep(-6.,6.,at.y-uTide));
    if(uFrom==3) c=mix(mix(INK,A.color,1.-smoothstep(0.,.12,l)),B.color,smoothstep(.55,1.,l));
  } else if(uFrom==2) c=mix(c,INK,smoothstep(-6.,6.,at.y-uTide));

  vC=c; vSq=square;
  gl_PointSize=size*uKeep*uDpr;
  gl_Position=vec4(at.x/uRes.x*2.-1.,1.-at.y/uRes.y*2.,z,1.);
  if(size<.35) gl_Position=vec4(3.,3.,0.,1.);
}`;

export const FRAGMENT = `#version 300 es
precision mediump float;
in vec3 vC; in float vSq; out vec4 o;
void main(){
  float a=mix(1.-smoothstep(.34,.5,length(gl_PointCoord-.5)),1.,vSq);
  if(a<.12) discard;
  o=vec4(vC*a,a);
}`;
