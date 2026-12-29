import {CanvasTexture,SRGBColorSpace} from 'three';

// Panel coordinates stay in drawing units, including on small touch devices.
// The worker hands off pixels, not generated WebGL textures. Create a canvas
// on the main thread too, so uploading it keeps the usual flipY semantics.
export function printing(key,width,height,draw){
 const mobile=matchMedia('(pointer:coarse)').matches||/iPhone|iPad|iPod|Android|Mobile/.test(navigator.userAgent);
 const scale=mobile?.75:1,c=document.createElement('canvas');
 c.width=width*scale;c.height=height*scale;
 const sheet=window.__tideInks?.[key];
 let areas;
 if(sheet){
   delete window.__tideInks[key];
   try{
     const dest=c.getContext('bitmaprenderer');
     if(dest) dest.transferFromImageBitmap(sheet.bitmap);
     else c.getContext('2d').drawImage(sheet.bitmap,0,0);
     areas=sheet.areas;
   }finally{sheet.bitmap.close()}
 }else{
   const g=c.getContext('2d');
   g.scale(scale,scale);
   areas=draw(g,width,height);
 }
 const tex=new CanvasTexture(c);tex.colorSpace=SRGBColorSpace;tex.anisotropy=8;
 return {tex,areas};
}
