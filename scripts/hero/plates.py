"""Blender EXRs -> web plates. usage: plates.py <exr prefix> <public/hero>"""
import numpy as np,cv2,sys,OpenEXR
def rd(f):
    c=OpenEXR.File(f).channels(); k=[x for x in c if x.startswith('RGB')][0]; return c[k].pixels[:,:,:3].astype('f4')
src,dst=sys.argv[1:3]
for g in('core','cool','warm'):
    a=np.nan_to_num(rd(f'{src}_{g}.exr'))
    s=cv2.resize(np.maximum(a-.25,0).clip(0,4),None,fx=.25,fy=.25,interpolation=cv2.INTER_AREA)
    bl=sum(w*cv2.GaussianBlur(s,(0,0),q) for w,q in((.16,4),(.12,14),(.10,44)))
    a+=cv2.resize(bl,(a.shape[1],a.shape[0]),interpolation=cv2.INTER_CUBIC)
    e=np.clip(a/3,0,1)**(1/2.4)*255; e+=np.random.default_rng(1).random(e.shape,'f4')-.5
    cv2.imwrite(f'{dst}/stage-{g}-v1.webp',np.clip(e+.5,0,255).astype('u1')[:,:,::-1],[cv2.IMWRITE_WEBP_QUALITY,84])
z=rd(src+'_depth.exr')[:,:,0]; z=np.where(z<.5,17,z); print('depth',z.min(),z.max())
n=np.clip(5.2/z,0,1); n=cv2.resize(n,(960,417),interpolation=cv2.INTER_AREA)
# smooth on purpose: sharp depth edges would tear the brass lines apart under parallax
n=cv2.GaussianBlur(n,(0,0),26)
cv2.imwrite(f'{dst}/stage-depth-v1.webp',np.round(n*255).astype('u1'),[cv2.IMWRITE_WEBP_QUALITY,95])
