"""A zombie from https://vinish.dev/free-3d-models/zombies cut down for the game: 60,000 to 90,000 triangles to about 6,500, all its cloth and
skin baked on one picture, and laid on the bones of assets/Soldier.glb. render/people/horde.js reads what comes out.
     pip install numpy scipy pillow xatlas open3d      (open3d wants libegl1 and libgl1)
     python3 tools/zombies.py zombie-walker.glb /tmp/out/walker.glb      then copy it to assets/zombies/
Next to the file comes a picture, -look.png: the cut one above, the full one below"""
import sys,time,re,os
import json,struct,io,numpy as np
from PIL import Image
CT={5126:np.float32,5125:np.uint32,5123:np.uint16,5121:np.uint8}
NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
class G:
    def __init__(s,f):
        b=open(f,'rb').read();n=struct.unpack('<I',b[12:16])[0];s.g=json.loads(b[20:20+n]);s.b=b[28+n:]
        s.par={c:i for i,x in enumerate(s.g['nodes']) for c in x.get('children',[])}
    def acc(s,i):
        a=s.g['accessors'][i];v=s.g['bufferViews'][a['bufferView']];t=CT[a['componentType']];k=NC[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);st=v.get('byteStride',0);it=np.dtype(t).itemsize*k
        if st and st!=it: r=np.stack([np.frombuffer(s.b,t,k,o+st*j) for j in range(a['count'])])
        else: r=np.frombuffer(s.b,t,a['count']*k,o).reshape(-1,k)
        r=r.copy()
        if a.get('normalized'): r=r.astype(np.float32)/np.iinfo(t).max
        return r
    def img(s,tex):
        i=s.g['images'][s.g['textures'][tex]['source']];v=s.g['bufferViews'][i['bufferView']];o=v.get('byteOffset',0)
        return np.asarray(Image.open(io.BytesIO(s.b[o:o+v['byteLength']])).convert('RGB')).astype(np.float32)/255
    def local(s,i):
        x=s.g['nodes'][i]
        if 'matrix' in x: return np.array(x['matrix'],float).reshape(4,4).T
        q=x.get('rotation',[0,0,0,1]);X,Y,Z,W=q
        R=np.array([[1-2*(Y*Y+Z*Z),2*(X*Y-Z*W),2*(X*Z+Y*W)],[2*(X*Y+Z*W),1-2*(X*X+Z*Z),2*(Y*Z-X*W)],[2*(X*Z-Y*W),2*(Y*Z+X*W),1-2*(X*X+Y*Y)]])
        M=np.eye(4);M[:3,:3]=R*np.array(x.get('scale',[1,1,1]));M[:3,3]=x.get('translation',[0,0,0]);return M
    def world(s,i): return (s.world(s.par[i]) if i in s.par else np.eye(4))@s.local(i)
import open3d as o3d
def smp(img,uv):
    h,w=img.shape[:2];x=(uv[:,0]%1)*w-.5;y=(uv[:,1]%1)*h-.5;x0=np.floor(x).astype(int);y0=np.floor(y).astype(int);fx=(x-x0)[:,None];fy=(y-y0)[:,None]
    a=img[y0%h,x0%w];b=img[y0%h,(x0+1)%w];c=img[(y0+1)%h,x0%w];d=img[(y0+1)%h,(x0+1)%w]
    return (a*(1-fx)+b*fx)*(1-fy)+(c*(1-fx)+d*fx)*fy
lin=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
srgb=lambda c:np.where(c<=.0031308,c*12.92,1.055*np.clip(c,0,1)**(1/2.4)-.055)
def prims(f):
    g=G(f);out=[];C={}
    def im(t):
        if t not in C:C[t]=g.img(t)
        return C[t]
    for p in g.g['meshes'][0]['primitives']:
        A=p['attributes'];m=g.g['materials'][p['material']];b=m['pbrMetallicRoughness']
        o=dict(name=m['name'],v=g.acc(A['POSITION']),n=g.acc(A['NORMAL']),j=g.acc(A['JOINTS_0']),w=g.acc(A['WEIGHTS_0']).astype(float),f=g.acc(p['indices']).reshape(-1,3).astype(np.int64),
          uv=g.acc(A['TEXCOORD_0']) if 'TEXCOORD_0' in A else None,c=g.acc(A['COLOR_0'])[:,:3] if 'COLOR_0' in A else None,base=np.array(b.get('baseColorFactor',[1,1,1,1])[:3]),rough=b.get('roughnessFactor',1),
          tex=im(b['baseColorTexture']['index']) if 'baseColorTexture' in b else None,nt=im(m['normalTexture']['index']) if 'normalTexture' in m else None)
        o['w']/=o['w'].sum(1,keepdims=True);out.append(o)
    return g,out
class High:
    def __init__(s,ps):
        s.ps=ps;s.sc=o3d.t.geometry.RaycastingScene()
        for p in ps:s.sc.add_triangles(o3d.core.Tensor(p['v'].astype(np.float32)),o3d.core.Tensor(p['f'].astype(np.uint32)))
    def shade(s,gid,pid,bu):
        """linear colour, normal"""
        N=len(gid);col=np.zeros((N,3));nor=np.zeros((N,3))
        for k,p in enumerate(s.ps):
            q=np.where(gid==k)[0]
            if not len(q):continue
            t=p['f'][pid[q]];B=np.stack([1-bu[q].sum(1),bu[q,0],bu[q,1]],1)[:,:,None]
            c=np.tile(p['base'],(len(q),1)).astype(float)
            if p['c'] is not None:c=c*(p['c'][t]*B).sum(1)
            n=(p['n'][t]*B).sum(1);n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9
            if p['uv'] is not None:
                u=(p['uv'][t]*B).sum(1)
                if p['tex'] is not None:c=c*lin(smp(p['tex'],u))
                if p['nt'] is not None:
                    m=smp(p['nt'],u)*2-1
                    e1=p['v'][t[:,1]]-p['v'][t[:,0]];e2=p['v'][t[:,2]]-p['v'][t[:,0]];d1=p['uv'][t[:,1]]-p['uv'][t[:,0]];d2=p['uv'][t[:,2]]-p['uv'][t[:,0]]
                    r=d1[:,0]*d2[:,1]-d2[:,0]*d1[:,1];r=np.where(abs(r)<1e-12,1e-12,r)[:,None]
                    T=(e1*d2[:,1:]-e2*d1[:,1:])/r;Bt=(e2*d1[:,:1]-e1*d2[:,:1])/r
                    T=T-n*(T*n).sum(1,keepdims=True);T/=np.linalg.norm(T,axis=1,keepdims=True)+1e-9
                    X=np.cross(n,T);X*=np.sign((X*Bt).sum(1,keepdims=True))+1e-9
                    # glTF: +Y up in texture = -V
                    n=T*m[:,:1]-X*m[:,1:2]+n*m[:,2:];n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9
            col[q]=c;nor[q]=n
        return col,nor
def view(sc,shade,eye,at,w=500,h=900,fov=30):
    r=sc.create_rays_pinhole(fov_deg=fov,center=at,eye=eye,up=[0,1,0],width_px=w,height_px=h)
    a=sc.cast_rays(r);t=a['t_hit'].numpy().ravel();ok=np.isfinite(t);im=np.full((w*h,3),.18)
    g=a['geometry_ids'].numpy().ravel()[ok];p=a['primitive_ids'].numpy().ravel()[ok];b=a['primitive_uvs'].numpy().reshape(-1,2)[ok]
    c,n=shade(g,p,b);d=r.numpy().reshape(-1,6)[ok,3:];n=np.where((n*d).sum(1,keepdims=True)>0,-n,n)
    L=np.array([.5,.6,.7]);L/=np.linalg.norm(L);L=L if eye[2]>0 else L*[1,1,-1]
    im[ok]=c*(.45+1.9*np.clip(n@L,0,1))[:,None]
    return (np.clip(srgb(im),0,1)*255).astype(np.uint8).reshape(h,w,3)
import xatlas
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
src_,out=sys.argv[1:3];name=os.path.basename(src_)[:-4].replace('zombie-','');T0=time.time();log=lambda *a:print(f'{time.time()-T0:5.1f}',*a,flush=True)
PLAYERS=('rifleman','scout','gunner','engineer')   # the living: tools/players.py dresses and paints them, more triangles, a bigger sheet, no legs to lose
living=os.path.basename(out)[:-4] in PLAYERS
S=int(sys.argv[3]) if len(sys.argv)>3 else 2048 if living else 1024
rng=np.random.default_rng(1)
g,ps=prims(src_)
sk=g.g['skins'][0];J=[g.g['nodes'][i]['name'].split(':')[-1] for i in sk['joints']];W={n:g.world(i)[:3,3] for n,i in zip(J,sk['joints'])}
who=os.path.basename(out)[:-4];costume=None
if living or who in('clown','gasmask','sister','butcher','undertaker','sack'):
    import importlib.util as iu
    def other(n):
        sp=iu.spec_from_file_location(n,os.path.join(os.path.dirname(os.path.abspath(__file__)),n+'.py'));m=iu.module_from_spec(sp);sp.loader.exec_module(m);return m
    costume=other('costumes')
    if living:costume.players=other('players')
    ps=costume.dress(who,ps,J,W)
H=High(ps);full=H.sc
# what goes with what: class -> (materials of the high model, triangles)
CLS={'skin':(r'^Skin',2900),'hair':(r'^Hair',900),'eye':(r'^Eye',56),'mouth':(r'^(Gum|Teeth)',320),
 'top':(r'^(Shirt|Button|Tie|Blouse|Camo|Tee|Tank|Sport|Scrub|Orange)',900),'legs':(r'^(Denim|Shorts|Skirt|Leggings|Stripe)',900),
 'shoe':(r'^(Sneaker|Lace|Boot|Leather)',360),'sole':(r'^Sole',130),'vest':(r'^(Vest|Strap|HiVis|Reflect|Suit|Lapel)',800),
 'belt':(r'^(Belt|Buckle)',160),'helmet':(r'^(Helmet|Hat)',260),'bone':(r'^Bone',200),'boil':(r'^Boil',500),
 'mask':(r'^(Hood|Ring|Snout)',1100),'kit':(r'^(Hose|Canister)',520),'trim':(r'^(Ruff|Wig)',1700),'nose':(r'^(Nose|Pom)',330),'apron':(r'^(Apron|Gown|Coat)',900)}
def own(cl,rx=None,n=None):CLS[cl]=(rx or CLS[cl][0],n or CLS[cl][1])
if name in('soldier','nurse','prisoner'):own('top',n=1800);own('skin',n=2300)
if name=='nurse':own('top',r'^Scrub');own('shoe',r'^(Tee|Lace)')
if name=='office-worker':own('vest',n=1700);own('top',n=500);own('skin',n=2300)
if name=='crawler':own('skin',n=3800)
if who=='gasmask':own('top',n=1000);own('legs',n=700);own('skin',n=1100)
if who=='clown':own('skin',n=1900);own('top',n=1500)
if who=='sister':own('apron',n=1500);own('helmet',n=620);own('top',n=900)
if who=='undertaker':own('helmet',n=420)
if who=='sack':own('skin',n=1300);own('mask',n=1300);own('kit',n=420)
if name=='rotten':own('skin',n=4600);own('hair',n=500)
if name=='woman':own('hair',n=1400)
DROP=r'^(Lace|Button|Buckle|Strap)'
if living:CLS=costume.players.CLS[who];DROP=r'^$'
neck=W['Neck'][1]+.04;hx=W['LeftHand'][0]
def warp(v):
    v=v.astype(float).copy();d=np.maximum(0,v[:,1]-neck);s=1+(2.0 if living else 1.3)*np.clip(d/.08,0,1);o=v.copy()
    ctr=np.array([0,neck,0]);m=d>0;v[m]=ctr+(o[m]-ctr)*np.stack([1+(s[m]-1)]*3,1)
    for q in(-1,1):
        e=np.maximum(0,q*o[:,0]-hx);s=1+.7*np.clip(e/.05,0,1);m=e>0;c=W['LeftHand'] if q>0 else W['RightHand'];v[m]=c+(o[m]-c)*s[m,None]
    return v
def weld(v,f):
    _,a,i=np.unique(np.round(v*2e5).astype(np.int64),axis=0,return_index=True,return_inverse=True);f=i.ravel()[f];k=(f[:,0]!=f[:,1])&(f[:,1]!=f[:,2])&(f[:,0]!=f[:,2]);return v[a],f[k],k
def rays(o,d,far):
    return full.cast_rays(o3d.core.Tensor(np.hstack([o,d]).astype(np.float32)))['t_hit'].numpy()<far
def hemi(n,k):
    r=rng.normal(size=(len(n),k,3));r/=np.linalg.norm(r,axis=2,keepdims=True);r=r+n[:,None]*1.02;return r/np.linalg.norm(r,axis=2,keepdims=True)
low=[]
for cl,(rx,budget) in CLS.items():
    src=[p for p in ps if re.match(rx,p['name'])]
    if not src:continue
    hs=High(src);geo=[p for p in src if not re.match(DROP,p['name'])];vs=[];fs=[];o=0
    for p in geo:
        f=p['f']
        if cl in('skin','top') or living and cl in('eye','legs'):
            # what nobody can see under the clothes goes
            c=p['v'][f].mean(1);n=np.cross(p['v'][f[:,1]]-p['v'][f[:,0]],p['v'][f[:,2]]-p['v'][f[:,0]]);n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-12
            d=hemi(n,24);hit=rays(np.repeat(c+n*4e-4,24,0),d.reshape(-1,3),.6).reshape(-1,24);see=(~hit).mean(1)>.05
            # and what touches something seen stays, one ring wide
            vv,ff,k=weld(p['v'],f);s2=np.zeros(len(vv),bool);kk=see[k];s2[ff[kk].ravel()]=True;keep=np.zeros(len(f),bool);keep[np.where(k)[0]]=s2[ff].any(1);log(p['name'],'seen',keep.sum(),'of',len(f));f=f[keep]
        vs.append(p['v']);fs.append(f+o);o+=len(p['v'])
    v=np.vstack(vs);f=np.vstack(fs);v,f,_=weld(v,f);wv=warp(v)
    if cl=='hair' and not living:
        # thin strands: drop most, thicken none
        nc,lab=connected_components(coo_matrix((np.ones(len(f)*2),(np.r_[f[:,0],f[:,1]],np.r_[f[:,1],f[:,2]])),(len(v),len(v))),False)
        cnt=np.bincount(lab[f[:,0]],minlength=nc);log('hair pieces',nc,np.sort(cnt)[::-1][:12],np.median(cnt))
    m=o3d.geometry.TriangleMesh(o3d.utility.Vector3dVector(wv),o3d.utility.Vector3iVector(f))
    q=m.simplify_quadric_decimation(budget,boundary_weight=4.0 if living or cl in('top','legs','skin') else 1.0)
    q.remove_degenerate_triangles();q.remove_unreferenced_vertices()
    lw=np.asarray(q.vertices);lf=np.asarray(q.triangles)
    # back to the real size, and the weights of the spot they came from
    wsc=o3d.t.geometry.RaycastingScene();ids=[]
    for p in geo: wsc.add_triangles(o3d.core.Tensor(warp(p['v']).astype(np.float32)),o3d.core.Tensor(p['f'].astype(np.uint32)))
    a=wsc.compute_closest_points(o3d.core.Tensor(lw.astype(np.float32)));gi=a['geometry_ids'].numpy();pi=a['primitive_ids'].numpy();bu=a['primitive_uvs'].numpy()
    lv=np.zeros((len(lw),3));we=np.zeros((len(lw),len(J)))
    for k,p in enumerate(geo):
        s=np.where(gi==k)[0]
        if not len(s):continue
        t=p['f'][pi[s]];B=np.stack([1-bu[s].sum(1),bu[s,0],bu[s,1]],1);lv[s]=(p['v'][t]*B[:,:,None]).sum(1)
        for c in range(3):
            for e in range(p['j'].shape[1]): np.add.at(we,(s,p['j'][t[:,c],e]),B[:,c]*p['w'][t[:,c],e])
    low.append(dict(cl=cl,v=lv,wv=lw,f=lf,w=we,hs=hs));log(cl,len(lf),'triangles',len(lv),'points')
low.sort(key=lambda l:l['cl']=='eye')
left=[p['name'] for p in ps if not any(re.match(q[0],p['name']) for q in CLS.values())];assert not left,left
# one sheet
V=np.vstack([l['v'] for l in low]);WV=np.vstack([l['wv'] for l in low]);WE=np.vstack([l['w'] for l in low]);o=0;F=[];FC=[]
for k,l in enumerate(low):F.append(l['f']+o);FC+= [k]*len(l['f']);o+=len(l['v'])
F=np.vstack(F);FC=np.array(FC)
# strands of hair are many and dark: they get little of the sheet
WV=WV*np.concatenate([[((.16 if living else .3) if l['cl'] in('hair','locks') else 1)]*len(l['v']) for l in low])[:,None]
fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);VN=np.zeros_like(V)
for c in range(3):np.add.at(VN,F[:,c],fn)
bad=np.linalg.norm(VN,axis=1)<1e-14;VN[bad]=[0,1,0];VN/=np.linalg.norm(VN,axis=1,keepdims=True)
at=xatlas.Atlas();at.add_mesh(WV.astype(np.float32),F.astype(np.uint32),VN.astype(np.float32))
co=xatlas.ChartOptions();co.max_iterations=4;co.normal_deviation_weight=2.0;co.max_cost=2.0
po=xatlas.PackOptions();po.resolution=S;po.padding=3;po.bruteForce=False;po.create_image=False
best=None
for tpu in(np.linspace(.62,.24,20) if living else np.linspace(1.3,.45,18))*S/1.9:
    a2=xatlas.Atlas();a2.add_mesh(WV.astype(np.float32),F.astype(np.uint32),VN.astype(np.float32));po.texels_per_unit=float(tpu);a2.generate(co,po)
    if a2.atlas_count==1:break
assert a2.atlas_count==1,'does not fit on the sheet'
vm,f2,uv=a2[0];f2=f2.astype(np.int64);log('sheet',a2.width,a2.height,'charts',a2.chart_count,'points',len(vm),'tpu',tpu,'use',a2.utilization)
P=V[vm];N=VN[vm];WE=WE[vm]
# xatlas keeps the order of the triangles
assert (vm[f2]==F).all()
px=uv*S
# which texel is where
TI=-np.ones((S,S),int);BC=np.zeros((S,S,3))
def raster(t,grow):
    a,b,c=px[f2[t]];lo=np.floor(np.minimum(np.minimum(a,b),c)-grow).astype(int).clip(0,S-1);hi=np.ceil(np.maximum(np.maximum(a,b),c)+grow).astype(int).clip(0,S-1)
    X,Y=np.meshgrid(np.arange(lo[0],hi[0]+1),np.arange(lo[1],hi[1]+1));x=X+.5;y=Y+.5
    D=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
    if abs(D)<1e-9:return
    u=((x-a[0])*(c[1]-a[1])-(c[0]-a[0])*(y-a[1]))/D;v=((b[0]-a[0])*(y-a[1])-(x-a[0])*(b[1]-a[1]))/D;w=1-u-v
    k=(u>=-1e-6)&(v>=-1e-6)&(w>=-1e-6)&(TI[Y,X]<0);TI[Y[k],X[k]]=t;BC[Y[k],X[k]]=np.stack([w,u,v],-1)[k]
for t in range(len(f2)):raster(t,0)
cnt_=np.bincount(TI[TI>=0],minlength=len(f2));d_=px[f2];a_=d_[:,1]-d_[:,0];b_=d_[:,2]-d_[:,0];ar=abs(a_[:,0]*b_[:,1]-a_[:,1]*b_[:,0])/2;log('lost to overlap: %.3f'%(1-cnt_.sum()/ar.sum()),{l['cl']:round(float(ar[FC==i].sum()/S/S),3) for i,l in enumerate(low)})
ty,tx=np.where(TI>=0);ti=TI[ty,tx];b=BC[ty,tx][:,:,None];log('texels',len(ti))
pp=(P[f2[ti]]*b).sum(1);nn=(N[f2[ti]]*b).sum(1);nn/=np.linalg.norm(nn,axis=1,keepdims=True)+1e-12
col=np.zeros((len(ti),3));nor=np.zeros((len(ti),3));ao=np.ones(len(ti))
for k,l in enumerate(low):
    s=np.where(FC[ti]==k)[0]
    if not len(s):continue
    a=l['hs'].sc.compute_closest_points(o3d.core.Tensor(pp[s].astype(np.float32)));G_=a['geometry_ids'].numpy();I=a['primitive_ids'].numpy();U=a['primitive_uvs'].numpy()
    if l['cl'] in('top','legs','shoe','vest','belt','skin','coat','scarf'):
        off=.009 if l['cl']!='skin' else .003
        r=l['hs'].sc.cast_rays(o3d.core.Tensor(np.hstack([pp[s]+nn[s]*off,-nn[s]]).astype(np.float32)));h=r['t_hit'].numpy()<off*1.6
        G_=np.where(h,r['geometry_ids'].numpy(),G_);I=np.where(h,r['primitive_ids'].numpy(),I);U=np.where(h[:,None],r['primitive_uvs'].numpy(),U)
    c,n=l['hs'].shade(G_,I,U);flip=(n*nn[s]).sum(1)<-.2;n[flip]*=-1;col[s]=c;nor[s]=n
    d=hemi(nn[s],20);ao[s]=1-rays(np.repeat(pp[s]+nn[s]*.004,20,0),d.reshape(-1,3),.12).reshape(-1,20).mean(1)
log('baked')
img=np.zeros((S,S,3));img[ty,tx]=col;A=np.ones((S,S));A[ty,tx]=ao
# soften the grain of the shade inside each patch
M=(TI>=0).astype(float)
from scipy.ndimage import gaussian_filter,distance_transform_edt
A=gaussian_filter(np.where(M>0,A,0),1.5)/np.maximum(gaussian_filter(M,1.5),1e-6)
img*=(.5+.5*np.clip(A*1.15,0,1))[:,:,None]
# darker and dirtier (his choice, January 1): washed out cloth, grey skin, grime in patches, mud from the ground up, old blood down the front
from scipy.ndimage import map_coordinates
def cloud(p,size,seed):
    g_=np.random.default_rng(seed).random((48,48,48));return map_coordinates(g_,((p/size)%48).T,order=1,mode='grid-wrap')
def rough(p,size,seed):return (cloud(p,size,seed)*4+cloud(p,size/2.1,seed+1)*2+cloud(p,size/4.3,seed+2)+cloud(p,size/9,seed+3)*.7)/7.7
if living:nor=costume.players.relief(who,pp,np.array([low[c_]['cl'] for c_ in FC])[ti],nor,W)
step=lambda a,b_,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b_-a),0,1))
k=np.array([low[c]['cl'] for c in FC])[ti];skin=(k=='skin');cloth=~skin&(k!='eye')&(k!='mouth')&(k!='bone')&(k!='mask')&(k!='kit')
c=img[ty,tx]
if costume:c=costume.paint(who,pp,k,c,W)
grey=(c@[.3,.59,.11])[:,None];red=np.clip((c[:,:1]-c[:,1:2]*1.6)/(c[:,:1]+1e-4),0,1)
raw=c.copy()
t_=np.where(skin,.35,np.where(cloth,.42,0))[:,None]*(1-red);c=c*(1-t_)+grey*t_
c=c*np.where(skin[:,None],[[.56,.58,.5]],np.where(cloth[:,None],[[.66,.62,.55]],[[.7,.62,.5]]))
q=rough(pp,.11,3)[:,None];g1=step(.47,.62,q)*np.where(cloth,.78,.5)[:,None]
c=c*(1-g1)+c*np.array([[.34,.27,.19]])*g1+np.array([[.006,.0045,.003]])*g1
mud=(1-step(.05,.62,pp[:,1:2]+(q-.5)*.6))*np.where(k=='eye',0,.65)[:,None]
c=c*(1-mud)+np.array([[.021,.015,.0095]])*(.6+q)*mud
# the mouth has run down the chin and the chest
chin=neck+.06;front=step(.0,.05,pp[:,2:3]);run=np.exp(-(pp[:,:1]/(.05+.09*np.clip((chin-pp[:,1:2])/.3,0,1)))**2)*(1-step(chin-.01,chin+.03,pp[:,1:2]))*step(chin-.42,chin-.05,pp[:,1:2])*front
bl=run*step(.4,.56,rough(pp*[1,.35,1],.05,9)[:,None])*.85;bl=np.where(((k=='hair')|(k=='kit')|(k=='nose'))[:,None],0,bl)
c=c*(1-bl)+np.array([[.028,.0035,.0025]])*bl
if living:c=raw
img[ty,tx]=np.where((k=='eye')[:,None]&(not living),img[ty,tx],c)
# turn the directions into the sheet's own
q=f2;e1=P[q[:,1]]-P[q[:,0]];e2=P[q[:,2]]-P[q[:,0]];d1=uv[q[:,1]]-uv[q[:,0]];d2=uv[q[:,2]]-uv[q[:,0]];r=d1[:,0]*d2[:,1]-d2[:,0]*d1[:,1];r=np.where(abs(r)<1e-12,1e-12,r)[:,None]
Tu=(e1*d2[:,1:]-e2*d1[:,1:])/r;Tv=(e2*d1[:,:1]-e1*d2[:,:1])/r
tu=Tu[ti]-nn*(Tu[ti]*nn).sum(1,keepdims=True);tu/=np.linalg.norm(tu,axis=1,keepdims=True)+1e-12
tv=np.cross(nn,tu);sg=np.sign((tv*Tv[ti]).sum(1,keepdims=True));tv*=np.where(sg==0,1,sg)
ts=np.stack([(nor*tu).sum(1),-(nor*tv).sum(1),np.maximum(.15,(nor*nn).sum(1))],1);ts/=np.linalg.norm(ts,axis=1,keepdims=True)
nm=np.zeros((S,S,3));nm[:]=[.5,.5,1];nm[ty,tx]=ts*.5+.5
ix=distance_transform_edt(M==0,return_distances=False,return_indices=True);img=img[ix[0],ix[1]];nm=nm[ix[0],ix[1]]
# two spots nothing uses, for what shows when the legs are torn off: flesh and bone
free=distance_transform_edt(np.pad(M==0,1))[1:-1,1:-1];spot=[]
for q_,(r_,base) in enumerate(((20,[.095,.008,.006]),(9,[.42,.34,.22]))):
    y_,x_=np.unravel_index(free.argmax(),free.shape);r_=min(r_,int(free[y_,x_])-3);assert r_>3,'no room on the sheet'
    ya,xa=slice(y_-r_,y_+r_+1),slice(x_-r_,x_+r_+1);n_=gaussian_filter(rng.random((2*r_+1,)*2),1.6);n_=(n_-n_.min())/np.ptp(n_)
    img[ya,xa]=np.array(base)*(.25+1.1*n_[:,:,None]);nm[ya,xa]=[.5,.5,1];spot.append((x_/S,y_/S,(r_-3)/S))
    gy,gx=np.mgrid[0:S,0:S];free=np.minimum(free,np.maximum(abs(gx-x_),abs(gy-y_))-r_)
C8=Image.fromarray((np.clip(srgb(img),0,1)*255+.5).astype(np.uint8));N8=Image.fromarray((nm*255+.5).astype(np.uint8))
# ---- onto the soldier's skeleton (centimeters, z up, looking along -y in his own space)
so=G(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../assets/Soldier.glb'));ss=so.g['skins'][0];SJ=[so.g['nodes'][i]['name'].split(':')[-1] for i in ss['joints']]
SB=np.linalg.inv(so.acc(ss['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1))[:,:3,3]
# his joints in the model's directions, in meters
D={n:np.array([-x,z,y])/100 for n,(x,y,z) in zip(SJ,SB)}
def rot(a,b):
    a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);v=np.cross(a,b);c=a@b;K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]);return np.eye(3)+K+K@K/(1+c)
floor=W['LeftFoot'][1]
for s in('Left','Right'):D[s+'Foot']=D[s+'Foot'].copy();D[s+'Foot'][1]=floor+.004
NEXT={'Hips':'Spine','Spine':'Spine1','Spine1':'Spine2','Spine2':'Neck','LeftArm':'LeftForeArm','LeftForeArm':'LeftHand','LeftUpLeg':'LeftLeg','LeftLeg':'LeftFoot'}
NEXT.update({k.replace('Left','Right'):v.replace('Left','Right') for k,v in list(NEXT.items()) if 'Left' in k})
PAR={J[sk['joints'].index(c)]:J[sk['joints'].index(p)] for c,p in g.par.items() if c in sk['joints'] and p in sk['joints']}
FINGERS={};HANDS=.87;X=np.zeros_like(P);XN=np.zeros_like(N);SW=np.zeros((len(P),len(SJ)))
for k,n in enumerate(J):
    w=WE[:,k:k+1]
    if not w.any():continue
    t=n
    while t not in D or n in('Jaw','HeadTop_End') and t!='Head':t=PAR[t]
    base=t
    if 'Hand' in base:
        if living and base in D and len(base)>base.index('Hand')+4:FINGERS[base]=(W[base]-W[base[:base.index('Hand')+4]])*HANDS
        base=base[:base.index('Hand')+4]      # the whole hand moves as one
    if 'Toe' in base:base=base[:base.index('Toe')]+'Foot'
    if 'Shoulder' in base:base='Spine2'
    A=np.eye(3)*(HANDS if living and 'Hand' in base else 1)
    if base in NEXT:
        a=W[NEXT[base]]-W[base];b_=D[NEXT[base]]-D[base];R=rot(a,b_);u=a/np.linalg.norm(a);A=R@(np.eye(3)+(np.linalg.norm(b_)/np.linalg.norm(a)-1)*np.outer(u,u))
    X+=w*((P-W[base])@A.T+D[base]+((D[t]-D[base])-(W[t]-W[base])*HANDS if living and t!=base and 'Hand' in t else 0));XN+=w*(N@np.linalg.inv(A));SW[:,SJ.index(t)]+=w[:,0]
XN/=np.linalg.norm(XN,axis=1,keepdims=True)
bp=np.stack([-X[:,0],X[:,2],X[:,1]],1)*100;bn=np.stack([-XN[:,0],XN[:,2],XN[:,1]],1)
top=np.argsort(-SW,1)[:,:4];tw=np.take_along_axis(SW,top,1);tw/=tw.sum(1,keepdims=True);w8=np.round(tw*255).astype(int);w8[:,0]+=255-w8.sum(1);top=np.where(w8>0,top,0)
# ---- the same body after a grenade: one leg gone at the thigh, the other below the knee. Same points, same sheet, other triangles
ne=int((np.array([low[c]['cl']=='eye' for c in FC])).sum());split=len(F)-ne
def line(x,y):
    a=np.arctan2(y,abs(x)-9.8);t=np.clip((x+5)/10,0,1);return 70+(36-70)*t+2.6*np.sin(a*3+x*.2)+1.7*np.sin(a*7+1)
gv=bp[:,2]-line(bp[:,0],bp[:,1]);add_={k_:[] for k_ in('p','n','u','j','w')};keep_=[];made_={};base_=len(bp)
def cutpoint(a,b):
    if (a,b) in made_:return made_[(a,b)]
    t=gv[a]/(gv[a]-gv[b]);n_=bn[a]*(1-t)+bn[b]*t
    for k_,x_ in zip('pnujw',(bp[a]*(1-t)+bp[b]*t,n_/(np.linalg.norm(n_)+1e-9),uv[a]*(1-t)+uv[b]*t,top[a],w8[a])):add_[k_].append(x_)
    made_[(a,b)]=base_+len(add_['p'])-1;return made_[(a,b)]
for tri in(() if living else f2[:split]):
    up_=gv[tri]>0
    if up_.all():keep_.append(tri);continue
    if not up_.any():continue
    i_=int(np.where(up_==(up_.sum()==1))[0][0]);a,b,c=np.roll(tri,-i_)
    if up_.sum()==1:keep_.append([a,cutpoint(a,b),cutpoint(a,c)])
    else:p_,q_=cutpoint(b,a),cutpoint(c,a);keep_+=[[p_,b,c],[p_,c,q_]]
cls_=np.zeros(len(bp),int);cls_[f2.ravel()]=np.repeat(FC,3);solid=np.array([low[c]['cl'] in('skin','legs','top','shoe','vest') for c in cls_])
def part(v,f,bone,s_):
    v=np.array(v,float);f=np.array(f);n_=np.zeros_like(v);q_=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]])
    for c in range(3):np.add.at(n_,f[:,c],q_)
    n_/=np.linalg.norm(n_,axis=1,keepdims=True)+1e-9;o_=base_+len(add_['p']);r2=np.random.default_rng(7)
    for p_,m_ in zip(v,n_):
        for k_,x_ in zip('pnujw',(p_,m_,np.array(s_[:2])+(r2.random(2)*2-1)*s_[2],[SJ.index(bone),0,0,0],[255,0,0,0])):add_[k_].append(x_)
    keep_.extend((f+o_).tolist())
r1=np.random.default_rng(11)
for bone,nxt,h_ in(() if living else (('LeftUpLeg','LeftLeg',70),('RightLeg','RightFoot',36))):
    A_,B_=SB[SJ.index(bone)],SB[SJ.index(nxt)];t=(A_[2]-h_)/(A_[2]-B_[2]);c_=A_+(B_-A_)*t
    near=bp[solid&(abs(bp[:,2]-h_)<5)&(np.hypot(bp[:,0]-c_[0],bp[:,1]-c_[1])<15)];near=near if len(near)>5 else bp[(abs(bp[:,2]-h_)<9)&(np.hypot(bp[:,0]-c_[0],bp[:,1]-c_[1])<15)]
    c_[:2]=(near[:,:2].max(0)+near[:,:2].min(0))/2;R_=np.median(np.hypot(*(near[:,:2]-c_[:2]).T))*.97;log('stump',bone,'radius %.1f'%R_)
    m_=14;v=[[c_[0],c_[1],h_-3.5]];f=[]
    for k_,(r_,z_) in enumerate(((.45,-2.5),(.8,.5),(1.,5.))):
        for i in range(m_):
            a=i/m_*2*np.pi;r_2=R_*r_*(1+(.16*r1.random()-.08 if k_<2 else 0));v.append([c_[0]+r_2*np.cos(a),c_[1]+r_2*np.sin(a),h_+z_+(r1.random()-.5)*(3 if k_<2 else 0)])
    for i in range(m_):
        j=(i+1)%m_;f.append([0,1+j,1+i])
        for k_ in(0,1):p_,q_=1+k_*m_,1+(k_+1)*m_;f+=[[p_+i,p_+j,q_+i],[p_+j,q_+j,q_+i]]
    part(v,f,bone,spot[0])
    # shreds
    for i in range(7):
        a=(i+r1.random()*.6)/7*2*np.pi;d=np.array([np.cos(a),np.sin(a)]);e=np.array([-d[1],d[0]]);w_=1.1+r1.random()*1.6;l_=5+r1.random()*9;p_=c_[:2]+d*R_*.96
        part([[*(p_-e*w_),h_+4],[*(p_+e*w_),h_+4],[*(p_+e*w_*.7+d*.8),h_-l_*.5],[*(p_-e*w_*.5+d*1.1),h_-l_*.45],[*(p_+d*.2+e*.4),h_-l_]],[[0,1,2],[0,2,3],[3,2,4]],bone,spot[0])
    # the bone that sticks out, broken off at a slant
    v=[];f=[];m_=7
    for z_,r_ in((3,1.9),(-5.5,1.6),(-7.5,2.1)):
        for i in range(m_):a=i/m_*2*np.pi;v.append([c_[0]+1+r_*np.cos(a),c_[1]+r_*np.sin(a),h_+z_-(2.6*np.cos(a)+r1.random() if z_<-7 else 0)])
    v.append([c_[0]+1,c_[1],h_-6]);
    for i in range(m_):
        j=(i+1)%m_
        for k_ in(0,1):p_,q_=k_*m_,(k_+1)*m_;f+=[[p_+i,q_+i,p_+j],[p_+j,q_+i,q_+j]]
        f.append([2*m_+i,3*m_,2*m_+j])
    part(v,f,bone,spot[1])
crawl=np.array(keep_,int)
if not living:bp=np.vstack([bp,add_['p']]);bn=np.vstack([bn,add_['n']]);uv=np.vstack([uv,add_['u']]);top=np.vstack([top,add_['j']]);w8=np.vstack([w8,add_['w']])
log('feet at',bp[:,2].min(),'top',bp[:,2].max())
# ---- the file
blobs=[];bv=[];ac=[]
def add(b,target=None):
    o=sum(len(x) for x in blobs);bv.append(dict(buffer=0,byteOffset=o,byteLength=len(b),**({'target':target} if target else {})));blobs.append(b+b'\0'*(-len(b)%4));return len(bv)-1
def acc(a,ct,ty,t,**k):ac.append(dict(bufferView=add(a.tobytes(),t),componentType=ct,count=len(a) if a.ndim>1 else a.size,type=ty,**k));return len(ac)-1
bf=bp.astype(np.float32);at_=dict(POSITION=acc(bf,5126,'VEC3',34962,min=bf.min(0).tolist(),max=bf.max(0).tolist()),NORMAL=acc(bn.astype(np.float32),5126,'VEC3',34962),TEXCOORD_0=acc(uv.astype(np.float32),5126,'VEC2',34962),JOINTS_0=acc(top.astype(np.uint8),5121,'VEC4',34962),WEIGHTS_0=acc(w8.astype(np.uint8),5121,'VEC4',34962,normalized=True))
i1=acc(f2[:split].astype(np.uint16).ravel(),5123,'SCALAR',34963);i2=acc(f2[split:].astype(np.uint16).ravel(),5123,'SCALAR',34963);i3=None if living else acc(crawl.astype(np.uint16).ravel(),5123,'SCALAR',34963)
def jpg(i,q):b=io.BytesIO();i.save(b,'JPEG',quality=q,subsampling=0 if q>86 else 2);return b.getvalue()
extra=dict(bones=SJ);hairprim=[]
if living:
    # where his own finger joints are, in the space of the bone before: the game moves the soldier's there
    BW=np.linalg.inv(so.acc(ss['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1));sp_=lambda v:np.array([-v[0],v[2],v[1]])*100;extra['fingers']={}
    for n,off in FINGERS.items():
        side=n[:n.index('Hand')+4];num=int(n[-1]);par=side if num==1 else n[:-1]+str(num-1);d=off-(FINGERS[par] if num>1 else 0);M_=BW[SJ.index(par)][:3,:3];extra['fingers'][n]=np.linalg.solve(M_,sp_(d)).round(4).tolist()
    V_,N_,U_,F_=costume.players.CARDS
    if V_:
        hv=np.vstack(V_)-W['Head']+D['Head'];hn=np.vstack(N_);hb=(np.stack([-hv[:,0],hv[:,2],hv[:,1]],1)*100).astype(np.float32);j_=np.zeros((len(hv),4),np.uint8);j_[:,0]=SJ.index('Head');w_=np.zeros((len(hv),4),np.uint8);w_[:,0]=255
        hairprim=[dict(attributes=dict(POSITION=acc(hb,5126,'VEC3',34962,min=hb.min(0).tolist(),max=hb.max(0).tolist()),NORMAL=acc(np.stack([-hn[:,0],hn[:,2],hn[:,1]],1).astype(np.float32),5126,'VEC3',34962),TEXCOORD_0=acc(np.vstack(U_).astype(np.float32),5126,'VEC2',34962),JOINTS_0=acc(j_,5121,'VEC4',34962),WEIGHTS_0=acc(w_,5121,'VEC4',34962,normalized=True)),indices=acc(np.vstack(F_).astype(np.uint16).ravel(),5123,'SCALAR',34963),material=2)];log('hair',len(np.vstack(F_)),'triangles')
def png(c):c=c.copy();c[:,:,:3]=srgb(c[:,:,:3]);b=io.BytesIO();Image.fromarray((np.clip(c,0,1)*255+.5).astype(np.uint8),'RGBA').save(b,'PNG',optimize=True);return b.getvalue()
im=[dict(mimeType='image/jpeg',bufferView=add(jpg(C8,86)),name='cloth'),dict(mimeType='image/jpeg',bufferView=add(jpg(N8,84)),name='relief')]+([dict(mimeType='image/png',bufferView=add(png(costume.players.strands(who))),name='strands')] if hairprim else [])
cr=g.g['asset'];doc=dict(asset=dict(version='2.0',generator='The Darker Sky, tools/zombies.py',copyright=cr['copyright']+'. Cut down to fewer triangles, baked on one picture and laid on another skeleton',extras=extra),
 scene=0,scenes=[dict(nodes=[0])],nodes=[dict(mesh=0,name=name)],meshes=[dict(primitives=[dict(attributes=at_,indices=i1,material=0),dict(attributes=at_,indices=i2,material=1)]+(hairprim if living else [dict(attributes=at_,indices=i3,material=0)]))],
 materials=[dict(name='body',doubleSided=True,pbrMetallicRoughness=dict(baseColorTexture=dict(index=0),metallicFactor=0,roughnessFactor=.8),normalTexture=dict(index=1)),dict(name='eyes')]+([dict(name='hair',doubleSided=True,alphaMode='MASK',pbrMetallicRoughness=dict(baseColorTexture=dict(index=2),metallicFactor=0,roughnessFactor=.6))] if hairprim else []),
 textures=[dict(source=i) for i in range(len(im))],images=im,accessors=ac,bufferViews=bv)
B=b''.join(blobs);doc['buffers']=[dict(byteLength=len(B))];js=json.dumps(doc,separators=(',',':')).encode();js+=b' '*(-len(js)%4)
open(out,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(js)+len(B))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(B),b'BIN\0')+B)
log('wrote',out,28+len(js)+len(B),'bytes',len(F),'triangles')
# ---- the cut one seen the same way
sc=o3d.t.geometry.RaycastingScene();sc.add_triangles(o3d.core.Tensor(P.astype(np.float32)),o3d.core.Tensor(f2.astype(np.uint32)))
ci=np.asarray(C8).astype(float)/255;ni=np.asarray(N8).astype(float)/255
def shade(g_,p,b):
    t=f2[p];B=np.stack([1-b.sum(1),b[:,0],b[:,1]],1)[:,:,None];u=(uv[t]*B).sum(1);n=(N[t]*B).sum(1);n/=np.linalg.norm(n,axis=1,keepdims=True);m=smp(ni,u)*2-1
    a=Tu[p]-n*(Tu[p]*n).sum(1,keepdims=True);a/=np.linalg.norm(a,axis=1,keepdims=True)+1e-9;v=np.cross(n,a);s=np.sign((v*Tv[p]).sum(1,keepdims=True));v*=np.where(s==0,1,s)
    return lin(smp(ci,u)),a*m[:,:1]-v*m[:,1:2]+n*m[:,2:]
Image.fromarray(np.vstack([np.hstack([view(x,y,[1.2,1.2,3.6],[0,.9,0])[::-1],view(x,y,[0,1,-3.8],[0,.9,0])[::-1],view(x,y,[.25,1.7,1.0],[0,1.6,0],700,900)[::-1]])[:, ::-1] for x,y in((sc,shade),(H.sc,H.shade))])).resize((1275,1350)).save(out[:-4]+'-look.png')
