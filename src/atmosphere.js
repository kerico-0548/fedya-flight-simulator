// These shaders mix display-space aerial textures and manually integrate haze.
// The same wind and sun vectors drive the visible cloud volume and ground shadows.
const noise=`
uniform sampler2D noiseMap;
float n(vec2 p){return texture2D(noiseMap,p/256.).r;}
float f(vec2 p){return .5*n(p)+.25*n(p*2.08)+.15*n(p*4.17)+.07*n(p*8.4)+.03*n(p*17.3);}
float cloudField(vec2 p){
 vec2 a=mat2(.8,-.6,.6,.8)*p;
 return .54*f(p)+.34*f(a*2.71+vec2(13.,33.))+.12*n(a*13.);
}
`
export const skyShader=noise+`
varying vec3 dir;
uniform vec3 zenith,haze,sun;
uniform vec2 offset;
uniform float day,cloud,t,baseAlt;
void main(){
 vec3 d=normalize(dir);
 float y=max(.001,d.y);
 float h=clamp(cameraPosition.y/12400.,0.,1.);
 vec3 sky=mix(zenith,zenith*vec3(.31,.44,.69),h);
 vec3 col=mix(haze,sky,pow(smoothstep(-.032,.57-.22*h,d.y),.56));
 float g=max(0.,dot(d,sun));
 float pale=smoothstep(.55,.83,sun.y);
 vec3 warmLight=mix(vec3(1.,.61,.327),vec3(.93,.975,1.),pale);
 vec3 light=mix(vec3(.74,.82,1.),warmLight,smoothstep(.19,.62,day));
 float halo=pow(g,16.)*.14+pow(g,370.)*.37+pow(g,2400.)*.35;
 col+=light*(halo+smoothstep(.99990,.99996,g));
 col+=vec3(.31,.096,.04)*pow(g,4.)*max(0.,1.-y*6.)*day*(1.-pale);
 if(day<.2){
  float stars=n(floor(d.xz*1734.)+.5);
  col+=smoothstep(.994,1.,stars)*smoothstep(.1,.39,y)*.79;
 }
 vec2 track=offset+cameraPosition.xz+vec2(t*4.9,t*1.6);
 // Thin cirrus at high altitude.
 vec2 stratus=d.xz/(y+.04)*vec2(1.74,5.51)+track*.00012;
 float c=f(stratus);
 col=mix(col,light*sqrt(day),smoothstep(.49,.74,c)*smoothstep(.024,.26,y)*.31);
 #ifdef PUFFS
 if(d.y>.01&&cameraPosition.y<baseAlt+1600.){
  float zen=smoothstep(.015,.16,d.y);
  float lower=max(baseAlt,cameraPosition.y+24.);
  float thick=clamp(baseAlt+1600.-lower,0.,1600.);
  vec3 cumulus=vec3(0.);
  float trans=1.;
  for(int j=0;j<LAYERS;j++){
   float z=(float(j)+.42)/float(LAYERS);
   float alt=lower+z*thick;
   float t0=(alt-baseAlt)/1600.;
   vec2 st=(track+d.xz*(alt-cameraPosition.y)/max(.062,d.y))*.000316;
   float shift=cloud+.34*pow(abs(t0-.37),1.46);
   float dens=smoothstep(shift-.037,shift+.115,cloudField(st));
   float sunward=f(st+sun.xz*.29);
   float lighting=clamp(.24+.78*t0+(shift-sunward)*2.12+.36*pow(g,6.),0.,1.);
   vec3 base=mix(vec3(.45,.515,.64),vec3(.69,.595,.63),1.-pale)*day;
   vec3 white=mix(vec3(1.,.81,.673),vec3(.99,1.,1.),pale)*sqrt(day);
   vec3 layer=mix(base,white,lighting)+light*halo*.59;
   float opacity=dens*(1.68/float(LAYERS))*thick/1600.;
   cumulus+=layer*(trans*opacity);trans*=1.-opacity;
  }
  col=mix(col,cumulus+trans*col,zen);
 }
 #else
 float cover=smoothstep(cloud,cloud+.21,c)*smoothstep(.02,.18,y);
 col=mix(col,vec3(.92,.948,.96)*day,cover*.5);
 #endif
 gl_FragColor=vec4(col,1.);
}`

export const groundShader=noise+`
varying vec3 info;
varying vec3 wp;
varying vec3 norm;
varying float shade;
uniform sampler2D globe,fields,forestMap,cliffs,blocks,region;
uniform vec2 regionShift,offset;
uniform vec3 haze,sun;
uniform float fogD,t,day,cloud,baseAlt;

vec3 water(vec2 pos,float depth,float d,vec3 view){
 float swell=f(pos*.00113+vec2(t*.026,.0));
 vec2 a=pos*vec2(.064,.294);
 float ripple=n(a+t*.617)*.58+n(a*2.57-t*.31)*.42;
 float ripple2=n(pos*vec2(.13,.027)-t*.364);
 float scale=mix(1.,.33,smoothstep(270.,4400.,d));
 vec3 w=normalize(vec3(.19*(ripple-.5)*scale,1.,.27*(ripple2-.5)*scale));
 vec3 refl=reflect(view,w);
 float g=pow(max(0.,dot(refl,sun)),468.);
 float tropics=1.-smoothstep(.08,.29,abs(info.y-.5));
 float shoal=clamp((depth+5.25)*.21,0.,1.);
 float shallow=clamp(shoal*(1.35+.68*swell)+tropics*(swell-.32)*.65,0.,1.);
 vec3 deep=mix(vec3(.029,.174,.26),vec3(.021,.205,.317),tropics);
 vec3 blue=mix(deep,vec3(.097,.577,.543),shallow)*(.79+.39*swell);
 float fresnel=pow(1.-clamp(abs(dot(view,w)),0.,1.),4.5);
 blue=mix(blue,haze,.52*fresnel);
 blue+=g*vec3(1.,.786,.46)*(.5+1.79*ripple);
 float surf=smoothstep(.56,.82,shoal+.09*sin(shoal*65.+swell*16.-2.4*t));
 blue+=vec3(.76,.819,.78)*surf*(.46+.47*ripple);
 return blue;
}
vec3 tiled(sampler2D tex,vec2 uv,float blend){
 vec3 a=texture2D(tex,uv).rgb;
 vec3 b=texture2D(tex,mat2(.8,.6,-.6,.8)*uv*1.29+vec2(.39,.13)).rgb;
 return mix(a,b,blend);
}
void main(){
 vec2 p=wp.xz+offset;
 float d=distance(wp,cameraPosition);
 float h=wp.y;
 vec3 view=normalize(wp-cameraPosition);
 vec3 realColor=texture2D(globe,info.xy).rgb;
 vec2 area=(wp.xz-regionShift)*vec2(1.,-1.)/48000.;
 float inside=1.-smoothstep(.419,.498,max(abs(area.x),abs(area.y)));
 vec3 atlas=texture2D(region,area+.5).rgb*inside;
 vec3 col;
 float night=1.-smoothstep(.25,.55,day);
 vec3 glow=vec3(0.);

 if(h< -1.){
  col=water(p,h,d,view);
 }else{
  vec3 N=normalize(norm);
  float steep=1.-max(0.,N.y);
  vec2 st=mat2(.915,-.403,.403,.915)*p;
  float small=n(p*.099);
  float fine=n(st*.69)*.45+n(p*.251)*.33+n(p*3.1)*.22;
  float canopy=n(p*.045)*.45+n(p*.015)*.55;
  float fieldShape=f(p*.00057);
  float mixMap=smoothstep(.38,.655,fieldShape);
  vec2 uv=st*.00034+vec2(f(p*.00035),n(p*.00019))*.072;
  vec3 base=tiled(fields,uv,mixMap);
  float desert=smoothstep(.005,.147,realColor.r-realColor.g);
  float forest=smoothstep(.446,.565,f(p*.00082)+.085*(small-.5)+steep*.42);
  vec3 leaf=tiled(forestMap,st*.00149,1.-mixMap);
  // Subtle variations in planting direction, tree crowns and shaded forest margins.
  vec2 parcel=floor(st/vec2(217.,331.)+fieldShape*.64);
  float crop=n(parcel+.5);
  float rows=sin(dot(st,mix(vec2(.05,.81),vec2(.73,.18),step(.51,crop))));
  base*=1.+(crop-.5)*.24+.043*rows*(1.-smoothstep(230.,1260.,d));
  float rim=n((p+sun.xz*12.)*.045)-n((p-sun.xz*6.)*.045);
  leaf*=.735+.50*canopy+.28*rim*(1.-smoothstep(450.,3400.,d));
  col=mix(base,leaf,forest)*(1.-.33*forest*(1.-forest));
  float dry=f(p*.00049);
  vec3 sand=vec3(.81,.645,.454)*(.62+.66*dry+.22*(canopy-.42));
  col=mix(col,sand,desert);
  float snowLine=clamp(4220.-abs(info.y-.5)*4920.,1110.,3840.);
  float bare=max(smoothstep(snowLine-1790.,snowLine-420.,h+180.*fieldShape),smoothstep(.028,.198,steep));
  vec2 rockUV=vec2(st.x+.46*h,st.y-.64*h);
  vec3 granite=tiled(cliffs,rockUV*.00142,mixMap);
  granite*=mix(vec3(.843,.867,.88),vec3(1.18,.87,.61),desert);
  col=mix(col,granite,bare);
  float snow=smoothstep(snowLine-305.,snowLine+245.,h+675.*(fieldShape-.5)+341.*(canopy-.4)+346.*(small-.5)-1830.*steep);
  snow=max(snow,smoothstep(.7,.93,min(realColor.r,realColor.b)));
  col=mix(col,vec3(.903,.937,.99)*(.974+.125*(fine-.5)),snow);
  float built=smoothstep(.03,.76,mix(info.z,atlas.r,inside*.92)+(n(p*.00132)-.5)*.4);
  vec2 grid=p+vec2(n(p*.00029),n(p*.00042))*127.;
  vec3 city=tiled(blocks,grid*.00055,mixMap);
  float houses=n(floor(p/vec2(18.,13.))+.5);
  float urban=built*(1.-bare*.96)*(1.-snow*.6);
  col=mix(col,city,urban);
  // Bleached gravel near sea level and warm highlights on west-facing rock.
  float shore=(1.-smoothstep(-1.,1.15,h+small*.52))*(1.-urban);
  col=mix(col,vec3(.69,.628,.51)*(.78+.36*fine),shore);
  col=mix(col,realColor*1.17,smoothstep(4600.,42000.,d)*.37);
  col=mix(col,water(p,-4.4,d,view)*vec3(.76,.961,.9),smoothstep(.15,.83,atlas.b));
  col=mix(col,vec3(.397,.382,.347),smoothstep(.121,.92,atlas.g));
  float direct=max(0.,dot(N,sun));
  float low=1.-smoothstep(.24,.74,sun.y);
  float light=(.618+.743*direct)*mix(1.,shade,.658);
  col+=bare*vec3(.13,.071,.036)*direct*low*(1.-snow);
  col*=light*mix(vec3(.76,.838,1.10),vec3(1.17,1.025,.93),smoothstep(.007,.58,direct)*shade+.1*low);
  col*=1.+(.68*fine-.34)*(1.-smoothstep(185.,2430.,d));
  col+=vec3(.029,.019,.005)*smoothstep(.14,.66,low)*direct;
  #ifdef PUFFS
  float shadow=cloudField((p+sun.xz*2800.+vec2(t*4.9,t*1.6))*.000316);
  col*=1.-.225*smoothstep(cloud-.03,cloud+.132,shadow);
  #endif
  if(night>.0){
   float street=smoothstep(.46,.498,max(abs(fract(grid/vec2(208.,145.))-.5).x,abs(fract(grid/vec2(208.,145.))-.5).y));
   glow=vec3(1.05,.645,.24)*(urban*(step(.824,houses)*.8+street*.28)+atlas.g*.696)*night;
  }
 }
 float k=d/fogD;
 vec3 tint=mix(vec3(.168,.227,.393),vec3(1.135,1.077,1.02),day);
 col=col*tint+glow;
 float scatter=pow(max(0.,dot(view,sun)),8.)*.27*day;
 vec3 air=haze+vec3(1.,.72,.38)*scatter;
 float farHaze=smoothstep(43300.,58100.,length(wp.xz));
 col=mix(col,air,max(farHaze,1.-exp(-2.28*k*k-.41*k)));
 #ifdef PUFFS
 if(cameraPosition.y>baseAlt+340.&&wp.y<baseAlt+870.){
  float u=clamp((cameraPosition.y-baseAlt-810.)/(cameraPosition.y-wp.y),0.,1.);
  vec2 at=mix(cameraPosition.xz,wp.xz,u)+offset+vec2(t*4.9,t*1.6);
  float c=cloudField(at*.000316);
  float cloudCover=smoothstep(cloud,cloud+.117,c)*smoothstep(baseAlt+530.,baseAlt+1700.,cameraPosition.y);
  col=mix(col,vec3(.94,.955,1.)*sqrt(day)*(.655+.51*c),cloudCover*.956);
 }
 #endif
 gl_FragColor=vec4(col,1.);
}`
