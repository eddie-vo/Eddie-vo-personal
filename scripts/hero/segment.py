"""Matte and face mesh for the portrait. usage: segment.py <portrait.jpg> <workdir with seg.tflite and face.task>"""
import os, sys, mediapipe as mp, numpy as np, cv2
from mediapipe.tasks import python as P
from mediapipe.tasks.python import vision as V
im=cv2.imread(sys.argv[1]); os.chdir(sys.argv[2]); 
br=np.clip(255*(im/255.)**.55,0,255).astype('u1')
def seg(a):
    o=V.ImageSegmenterOptions(base_options=P.BaseOptions(model_asset_path='seg.tflite'),output_confidence_masks=True)
    with V.ImageSegmenter.create_from_options(o) as s:
        r=s.segment(mp.Image(image_format=mp.ImageFormat.SRGB,data=np.ascontiguousarray(a[:,:,::-1])))
        return 1-r.confidence_masks[0].numpy_view().squeeze()
full=seg(br); acc=np.zeros((1024,1024),'f4'); w=acc.copy()
acc+=full*.5; w+=.5
for y in (0,256,512):
  for x in (128,256,384):
    m=seg(br[y:y+512,x:x+512]); ww=np.outer(np.hanning(514)[1:-1],np.hanning(514)[1:-1]).astype('f4')
    acc[y:y+512,x:x+512]+=m*ww; w[y:y+512,x:x+512]+=ww
m=acc/w; np.save('m_raw.npy',m); np.save('m_full.npy',full)
o=V.FaceLandmarkerOptions(base_options=P.BaseOptions(model_asset_path='face.task'))
with V.FaceLandmarker.create_from_options(o) as f:
    r=f.detect(mp.Image(image_format=mp.ImageFormat.SRGB,data=np.ascontiguousarray(im[:,:,::-1])))
    L=np.array([[p.x*1024,p.y*1024,p.z*1024] for p in r.face_landmarks[0]]); np.save('lm.npy',L); print(L.min(0),L.max(0))
cv2.imwrite('mask.jpg',np.hstack([br,cv2.merge([(full*255).astype('u1')]*3),cv2.merge([(m*255).astype('u1')]*3)])[::2,::2])
