"""Portrait photo -> pixel-aligned surface gaussians (splats.npz). usage: portrait.py <portrait.jpg> <workdir>"""
import os,sys,cv2,numpy as np
from scipy import ndimage as ni
from scipy.spatial import Delaunay
from scipy.interpolate import LinearNDInterpolator
im=cv2.imread(sys.argv[1],0).astype('f4')/255
os.chdir(sys.argv[2]); N=1024; yy,xx=np.mgrid[0:N,0:N].astype('f4')
m=np.maximum(np.load('m_full.npy'),np.load('m_raw.npy')).astype('f4')
# matte: fill interior, then refine the boundary against the brightened photo
b=ni.binary_fill_holes(ni.binary_closing(np.pad(m>.5,((0,40),(40,40)),mode='edge'),iterations=12))[:N,40:-40]
b=ni.binary_opening(b,iterations=5); l,n=ni.label(b); b=l==1+np.argmax(ni.sum(b,l,range(1,n+1)))
g=im**.45
soft=cv2.GaussianBlur(b.astype('f4'),(0,0),2.0)
al=cv2.ximgproc.guidedFilter(g,b.astype('f4'),7,2e-4) if hasattr(cv2,'ximgproc') else soft
core=ni.binary_erosion(b,iterations=7,border_value=1); out=~ni.binary_dilation(b,iterations=5)
# a smooth contour, set slightly inside the figure so no backdrop pixels come along
al[core]=1; al[out]=0; lv=cv2.GaussianBlur(.35*al+.65*b.astype('f4'),(0,0),3.2)
al=np.clip((lv-.5)/.26,0,1); al=al*al*(3-2*al)
np.save('alpha.npy',al)
# depth, in pixels, + toward the camera
lm=np.load('lm.npy')
hy=356   # jaw / neck line
def inflate(mask,cap):
    d=ni.distance_transform_edt(np.pad(mask,((0,300),(0,0)),mode='edge'))[:N]
    d=np.minimum(d,cap)/cap
    return cap*(1-(1-d)**2)   # finite slope at the outline, so it turns cleanly
b2=ni.binary_dilation(b,iterations=3)
body=b2.copy(); body[:300]=False
bz=cv2.GaussianBlur(inflate(b2,150).astype('f4')*.62,(0,0),12)
# arms sit slightly behind the chest
chest=np.exp(-((xx-512)/190)**4); bz=bz*(.72+.28*chest)
# head
oval=cv2.convexHull(lm[:,:2].astype('f4')).squeeze()
fm=np.zeros((N,N),'u1'); cv2.fillConvexPoly(fm,oval.astype('i4'),1); fm=fm.astype(bool)
z=LinearNDInterpolator(Delaunay(lm[:,:2]),-lm[:,2])(xx,yy)
cx,cy=(lm[:,0].min()+lm[:,0].max())/2,232.
ell=lambda rx,ry,rz:rz*np.sqrt(np.clip(1-((xx-cx)/rx)**2-((yy-cy)/ry)**2,0,1))
hz=ell(104,166,112)-72
w=ni.distance_transform_edt(fm); w=np.clip(w/40,0,1); w=w*w*(3-2*w); z=np.where(fm,np.nan_to_num(z),0)
hz=(1-w)*hz+w*z
hz=cv2.GaussianBlur(hz.astype('f4'),(0,0),3)
jaw=np.zeros((N,N),bool); jaw[:hy+6]=b2[:hy+6]
# head pixels: above the jaw contour of the face mesh, else anything above the collar near the head
# jaw skin just outside the mesh belongs to the head, not the collar behind it
ringm=ni.binary_dilation(fm,iterations=11)&~fm&(cv2.GaussianBlur(im,(0,0),1.2)>.2)&(yy<340)
idx=ni.distance_transform_edt(~fm,return_distances=False,return_indices=True)
edge=(np.nan_to_num(hz))[idx[0],idx[1]]-1.1*ni.distance_transform_edt(~fm)
hz=np.where(ringm&(yy>=270),edge,hz)
head=fm|((yy<300)&b2)|ringm
HZ=95.   # head sits forward of the neck
neckz=bz.copy(); zz=np.where(head,hz+HZ,bz)
zz=np.where(head,zz,np.minimum(bz,9e9))
print('depth range',zz[b].min(),zz[b].max(),'neck',bz[365,515],'chin',hz[345,515]+HZ)
np.save('z.npy',zz)
# how far each point turns with the head: 1 on the head, easing to 0 across the neck and collar so nothing tears
nd=ni.distance_transform_edt(~head); neckw=np.clip(1-nd/85,0,1); neckw=neckw*neckw*(3-2*neckw)
def splats(mask,zmap,img,alpha,step,turn):
    ys,xs=np.mgrid[step/2:N:step,step/2:N:step]; yi,xi=ys.astype(int),xs.astype(int); k=mask[yi,xi]&(alpha[yi,xi]>.04)
    ys,xs=ys[k]-.5,xs[k]-.5; sm=lambda a,s:cv2.GaussianBlur(a.astype('f4'),(0,0),s)
    s=lambda a:ni.map_coordinates(a,[ys,xs],order=1,mode='nearest')
    gx=ni.sobel(zmap,1)/8; gy=ni.sobel(zmap,0)/8
    return dict(x=xs,y=ys,z=s(zmap),gx=np.clip(s(gx),-2.2,2.2),gy=np.clip(s(gy),-2.2,2.2),c=s(img),a=s(alpha),w=turn[yi,xi][k].astype('f4'),r=np.full(len(xs),step*.62))
# fine splats where the photo carries detail
det=cv2.GaussianBlur(np.abs(cv2.Laplacian(im,cv2.CV_32F,ksize=3)),(0,0),4); skin=(im>.22)|head
skin=ni.binary_dilation(skin,iterations=5); mid=det>np.quantile(det[b],.62)
def tiles(k): # snap to 6px tiles so densities do not overlap
    t=k[:1020,:1020].reshape(170,6,170,6).any((1,3)); r=np.zeros((N,N),bool); r[:1020,:1020]=np.kron(t,np.ones((6,6),bool)); r[1020:]=r[1019]; return r
rim=ni.binary_dilation(b,iterations=5)&~ni.binary_erosion(b,iterations=9,border_value=1)
h1=tiles(skin|rim); h2=tiles(mid)&~h1; h3=~h1&~h2
# separate gradients for head and body, so the jaw edge is a true gap
parts=[]
turn=neckw
for msk,zm in((head,hz+HZ),(~head,bz)):
    for t,st in((h1,1.25),(h2,2),(h3,3)): parts.append(splats(msk&t,zm,im,al,st,turn))
# neck and collar continue behind the jaw
back=head&ni.binary_dilation(b2&~head,iterations=70)&(yy>262)&(np.abs(xx-516)<74)&ni.binary_erosion(b2,iterations=10)
fill=cv2.inpaint((im*255).astype('u1'),(head|(yy<352)).astype('u1'),5,cv2.INPAINT_TELEA).astype('f4')/255*.6
fill=cv2.GaussianBlur(fill,(0,0),5); fz=np.minimum(bz,(hz+HZ)-26)
parts.append(splats(back,fz,fill,np.ones_like(al),3,turn)); nb=len(parts[-1]['x'])
P={k:np.concatenate([p[k] for p in parts]).astype('f4') for k in parts[0]}; n=len(P['x']); print('splats',n,'backfill',nb)
# fit colours so the gaussian-blurred front view matches the photo
vis=np.arange(n)<n-nb; xs,ys=P['x'][vis],P['y'][vis]; tgt=P['c'][vis].copy(); c=tgt.copy(); r=P['r'][vis]
def ren(v):
    A=np.zeros((N,N),'f4');B=A.copy()
    for rr in np.unique(r):
        k=r==rr; X,Y=xs[k],ys[k]; x0=np.round(X).astype(int);y0=np.round(Y).astype(int); h=int(np.ceil(rr*3))
        for dy in range(-h,h+1):
            for dx in range(-h,h+1):
                u,q=x0+dx,y0+dy; ok=(u>=0)&(u<N)&(q>=0)&(q<N); W=np.exp(-.5*((u-X)**2+(q-Y)**2)/rr**2)
                np.add.at(A,(q[ok],u[ok]),(W*v[k])[ok]); np.add.at(B,(q[ok],u[ok]),W[ok])
    return A/np.maximum(B,1e-4)
for it in range(5):
    R=ren(c); e=(im-R); print(it,'rms',float(np.sqrt((e[core]**2).mean())))
    c=np.clip(c+.9*ni.map_coordinates(e,[ys,xs],order=1),0,1)
P['c'][vis]=c
np.savez('splats.npz',**P)
prev=np.hstack([im,R*al,(zz-zz[b].min())/(np.ptp(zz[b]))*b,al]); cv2.imwrite('sp.jpg',cv2.resize((np.clip(prev,0,1)**.6*255).astype('u1'),None,fx=.45,fy=.45,interpolation=3))
