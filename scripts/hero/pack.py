"""splats.npz (pixel-space surface gaussians) -> public/hero/portrait.evs  (gzip, planar, 16 bytes per splat)
layout: 'EVS1' u32 count f32 min[3] f32 max[3] f32 logScaleMin f32 logScaleMax | xu16 yu16 zu16 | s0 s1 s2 u8 | qx qy qz u8 (w>=0) | gray turn 0 a u8 (turn: how far the splat follows the head)"""
import numpy as np,gzip,struct,sys
from scipy.spatial.transform import Rotation as Ro
def write(path,p,s,q,rgba):
    # Morton-ish order compresses well and is close to spatial order
    o=np.lexsort((p[:,0],np.round(p[:,1]*64))); p,s,q,rgba=p[o],s[o],q[o],rgba[o]; n=len(p)
    lo,hi=p.min(0),p.max(0); u=np.round((p-lo)/(hi-lo)*65535).astype('<u2')
    ls=np.log(np.maximum(s,1e-5)); a,b=ls.min(),ls.max(); sb=np.round((ls-a)/(b-a)*255).astype('u1')
    q=q/np.linalg.norm(q,axis=1,keepdims=True); q=np.where(q[:,3:]<0,-q,q); qb=np.round((q[:,:3]*.5+.5)*255).astype('u1')
    c=np.round(np.clip(rgba,0,1)*255).astype('u1')
    raw=struct.pack('<4sI8f',b'EVS1',n,*lo,*hi,a,b)+u.T.tobytes()+sb.T.tobytes()+qb.T.tobytes()+c.T.tobytes()
    z=gzip.compress(raw,9); open(path,'wb').write(z); print(path,n,'splats',len(raw),'->',len(z))
if __name__=='__main__':
    D=5.2; P=np.load('splats.npz'); z=P['z']/512; z=z-.12; k=(D-z)/D
    p=np.stack([(P['x']-511.5)/512*k,(511.5-P['y'])/512*k,z],1)
    gx,gy=P['gx'],-P['gy']; g=np.hypot(gx,gy); st=np.sqrt(1+g*g); ux,uy=np.where(g>1e-4,gx/np.maximum(g,1e-4),1),np.where(g>1e-4,gy/np.maximum(g,1e-4),0)
    a1=np.stack([ux,uy,g],1)/st[:,None]; a2=np.stack([-uy,ux,0*ux],1); a3=np.cross(a1,a2)
    q=Ro.from_matrix(np.stack([a1,a2,a3],2)).as_quat()
    r=P['r']/512*k; s=np.stack([r*np.minimum(st,2.2),r,r*.12],1)
    c=P['c']; write(sys.argv[1],p.astype('f4'),s,q,np.stack([c,P['w'],0*c,P['a']],1))
