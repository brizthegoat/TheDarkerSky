"""The clothes of the players, for tools/costumes.py. Everything is made from the bare body of a living person: a shell of his own
skin for what sits close, hanging cloth for a coat, tubes and ribbons for the rest. Meters, arms stretched out, face along +z"""
import numpy as np
NAMES=('rifleman','scout','gunner','engineer')
# what goes with what: class -> (materials, triangles)
CLS=dict(rifleman={'skin':(r'^(Skin|Lash)',7600),'eye':(r'^Eye',260),'hair':(r'^Hair',500),'top':(r'^Shirt',1500),'legs':(r'^Denim',2000),'shoe':(r'^(Boot|Lace)',2100),'sole':(r'^Sole',260),
 'strap':(r'^(Brace|Belt)',560),'metal':(r'^(Buckle|Tag)',1500),'coat':(r'^Coat',4700),'button':(r'^Button',1200),'scarf':(r'^Scarf',2100)},
 scout={'skin':(r'^(Skin|Lash)',8600),'eye':(r'^Eye',260),'hair':(r'^Hair',500),'top':(r'^Shirt',1900),'legs':(r'^Denim',2600),'shoe':(r'^(Boot|Lace)',2100),'sole':(r'^Sole',260),
 'strap':(r'^(Brace|Belt|Strap|Knifehilt)',2900),'metal':(r'^(Buckle|Knifeblade)',1300),'coat':(r'^Coat',1900),'button':(r'^Button',350),'scarf':(r'^Scarf',1500)},
 gunner={'skin':(r'^(Skin|Lash)',6800),'eye':(r'^Eye',260),'hair':(r'^Hair',300),'top':(r'^Shirt',900),'legs':(r'^Denim',1600),'shoe':(r'^(Boot|Lace)',2000),'sole':(r'^Sole',260),
 'strap':(r'^(Belt|Strap)',650),'metal':(r'^Buckle',2200),'coat':(r'^Coat',5300),'button':(r'^Button',650),'apron':(r'^Apron',1300),'hat':(r'^Hat',1500),'wrap':(r'^Wrap',900),'glow':(r'^Glass',200),'smoke':(r'^(Cigar|Ash)',160)},
 engineer={'skin':(r'^(Skin|Lash)',7400),'eye':(r'^Eye',260),'hair':(r'^Hair',300),'top':(r'^Shirt',2000),'legs':(r'^Denim',2000),'shoe':(r'^(Boot|Lace)',2000),'sole':(r'^Sole',260),
 'strap':(r'^(Brace|Belt|Strap)',1500),'metal':(r'^Buckle',1300),'apron':(r'^Apron',1400),'hat':(r'^Hat',1300),'rope':(r'^Rope',5000),'pad':(r'^(Pad|Glove)',1300),'glow':(r'^Glass',80)})
# their heads, in meters: brow, bump and width of the nose, cheekbones, cheeks, jaw, temples, how long and narrow, how deep the lines, hair
MEN=dict(rifleman=dict(brow=.0060,bump=.0045,nose=.0018,cheek=.0046,hollow=-.0078,jaw=.0042,temple=-.0030,long=.0085,narrow=.075,old=1,hair=[.03,.019,.012],iris=[.11,.062,.028]),
 scout=dict(brow=.0052,bump=.0032,nose=.0028,cheek=.0066,hollow=-.0115,jaw=.0012,temple=-.0055,long=.0090,narrow=.095,old=1,hair=[.012,.010,.009],iris=[.07,.11,.13]),
 gunner=dict(brow=.0085,bump=.0060,nose=-.0030,cheek=.0036,hollow=-.0010,jaw=.0095,temple=0,long=.0050,narrow=-.025,old=1.5,hair=[.065,.061,.055],iris=[.075,.085,.09]),
 engineer=dict(brow=.0074,bump=.0058,nose=-.0008,cheek=.0056,hollow=-.0100,jaw=.0020,temple=-.0045,long=.0085,narrow=.06,old=1.9,hair=[.10,.094,.084],iris=[.09,.12,.14]))
FACE={}
CARDS=([],[],[],[])   # hair: points, normals, where on the strands, triangles
hypo=np.hypot
def dress(name,ps,out,J,W,h):
    add,drape,up,tube,ball,lathe,grid,normals,smooth,rng=[h[k] for k in('add','drape','up','tube','ball','lathe','grid','normals','smooth','rng')]
    import open3d as o3d
    from scipy.sparse import coo_matrix
    from scipy.ndimage import map_coordinates,gaussian_filter1d
    from scipy.spatial import cKDTree
    skin=[p for p in ps if p['name'].startswith('Skin')][0];V=skin['v'].astype(float);hip=W['Hips'][1];neck=W['Neck'][1];wrist=W['LeftHand'][0];knee=W['LeftLeg'][1];ank=W['LeftFoot'][1];sh=W['LeftArm'][0]
    from skimage.measure import marching_cubes
    from scipy.ndimage import gaussian_filter,label,maximum_filter
    # the bare body, his shorts included: under those the skin stops
    bare=[p for p in ps if p['name'].startswith(('Skin','Base'))];P=np.vstack([p['v'] for p in bare]).astype(float);SJ_=np.vstack([p['j'] for p in bare]);SW_=np.vstack([p['w'] for p in bare])
    def cloud(p,s,seed):return map_coordinates(np.random.default_rng(seed).random((40,)*3),((p/s)+9).T%40,order=1,mode='grid-wrap')-.5
    def relax(v,f,n,k=.6):
        e=np.vstack([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]);A=coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(len(v),)*2).tocsr();A.data[:]=1;d=np.maximum(np.asarray(A.sum(1)).ravel(),1)[:,None]
        for _ in range(n):v=v*(1-k)+(A@v)/d*k
        return v
    G=.005;LO=P.min(0)-.07;dim=np.ceil((P.max(0)+.07-LO)/G).astype(int);ax_=[LO[i]+G*np.arange(dim[i]) for i in range(3)];pts=np.stack(np.meshgrid(*ax_,indexing='ij'),-1).reshape(-1,3)
    sc_=o3d.t.geometry.RaycastingScene()
    for p in bare:sc_.add_triangles(o3d.core.Tensor(p['v'].astype(np.float32)),o3d.core.Tensor(p['f'].astype(np.uint32)))
    far=sc_.compute_distance(o3d.core.Tensor(pts.astype(np.float32))).numpy();bt=cKDTree(P)
    def follow(v,f=None):
        """the weights of the nearest spots on the body, evened out"""
        d,i=bt.query(v,k=6);q=1/(d+.004)**2;q/=q.sum(1,keepdims=True);WW=np.zeros((len(v),len(J)))
        for k in range(6):np.add.at(WW,(np.arange(len(v))[:,None],SJ_[i[:,k]]),SW_[i[:,k]]*q[:,k:k+1])
        if f is not None:WW=relax(WW,f,8)
        jj=np.argsort(-WW,1)[:,:4];ww=np.take_along_axis(WW,jj,1);return jj,ww/ww.sum(1,keepdims=True)
    def shell(mat,inside,off,color,soft=2,fold=None,shape=None,rag=False):
        """what sits close: everything nearer to the body than off(p), its outside made smooth over soft steps of 5 mm. inside(p): which part, fold(p): creases"""
        d=(far-off(pts)).reshape(dim);x_,y_=pts[:,0].reshape(dim),pts[:,1].reshape(dim);d=np.where((abs(x_)<.007)&(y_<.80),.02,d)
        lab,_=label(d>0);d=np.where(lab==lab[0,0,0],d,-.02);d=gaussian_filter(np.clip(d,-.02,.03),soft)
        v,f,_,_=marching_cubes(d,0.);v=v*G+LO;v=v.astype(float);f=f.astype(np.int64);f=f[inside(v)[f].all(1)];u=np.unique(f);m=-np.ones(len(v),int);m[u]=np.arange(len(u));v=v[u];f=m[f]
        v=relax(v,f,3,.5)
        # the cut follows the 5 mm steps: pull the edge straight
        e=np.sort(np.vstack([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]),1);k_=e[:,0]*len(v)+e[:,1];u_,c_=np.unique(k_,return_counts=True);e=u_[c_==1];e=np.stack([e//len(v),e%len(v)],1)
        if len(e):
            A=coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(len(v),)*2).tocsr();d_=np.asarray(A.sum(1)).ravel();on_=d_>0
            for _ in range(2 if rag else 25):v[on_]=v[on_]*.4+((A@v)[on_]/d_[on_][:,None])*.6
            v=np.where(on_[:,None],v,relax(v,f,2,.5))
        n=normals(v,f)
        if (n*(v-P[bt.query(v)[1]])).sum()<0:f=f[:,::-1];n=-n
        n=relax(n,f,3);n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9;v0=v
        if fold is not None:v=v+n*np.asarray(fold(v0)).reshape(-1,1)
        if shape is not None:v=shape(v,v0)
        j,w=follow(v0,f);q=dict(name=mat,v=v,n=normals(v,f),j=j,w=w,f=f,uv=None,c=None,base=np.array(color,float),rough=.8,tex=None,nt=None);out.append(q);return q
    def onto(p,d,mats,far=.5):
        """from far out back along d onto what is there"""
        sc=o3d.t.geometry.RaycastingScene()
        for q in ps+out:
            if q['name'].startswith(mats):sc.add_triangles(o3d.core.Tensor(q['v'].astype(np.float32)),o3d.core.Tensor(q['f'].astype(np.uint32)))
        d=np.broadcast_to(d,p.shape);r=sc.cast_rays(o3d.core.Tensor(np.hstack([p+d*far,-d]).astype(np.float32)))['t_hit'].numpy();return p+d*(far-np.where(np.isfinite(r),r,far))[:,None]
    def put(mat,v,f,color,bone=None,out_from=None):
        if isinstance(v,tuple):v,f=v
        add(mat,(v,f),bone or 'Spine2',color,out_from)
        if bone is None:out[-1]['j'],out[-1]['w']=follow(v)
        if bone is None and mat.startswith(('Button','Tag','Bucklebrace')) and mat!='Tagchain':j,w=follow(v.mean(0)[None]);out[-1]['j'],out[-1]['w']=np.repeat(j,len(v),0),np.repeat(w,len(v),0)   # hard things do not bend
        return out[-1]
    def ribbon(mat,path,side,nrm,width,color,thick=.003,bone=None):
        """a flat strap along path, side: which way is its width, nrm: which way is out"""
        n=len(path);side=np.broadcast_to(side,path.shape);nrm=np.broadcast_to(nrm,path.shape);w=np.broadcast_to(width,(n,))[:,None]
        R=np.stack([path-side*w/2,path-side*w/2+nrm*thick,path+side*w/2+nrm*thick,path+side*w/2],1);v,f=grid(R,True);return put(mat,v,f,color,bone,np.repeat(path,4,0).mean(0) if n<4 else None)
    def clean(ps,e_):
        """the cap of his own hair without the strands of the brows, those get painted"""
        from scipy.sparse.csgraph import connected_components
        hp=[p for p in ps if p['name'].startswith('Hair')][0];hv,f=hp['v'],hp['f'];lab=connected_components(coo_matrix((np.ones(len(f)*2),(np.r_[f[:,0],f[:,1]],np.r_[f[:,1],f[:,2]])),(len(hv),)*2),False)[1];hp['f']=f[(lab==np.bincount(lab).argmax())[f].all(1)];return hp
    def cards(root,nrm,flow,length,width,lift,c0,skull,seg=4,cols=(0,4),sag=.35):
        """a strip of hair per root, laid over the skull: every next piece goes on along the head, lift above it. Its light is that of a round head"""
        V_,N_,U_,F_=CARDS;n=len(root);b=sum(map(len,V_));t_=cKDTree(skull['v']);sn=skull['n'];p=root.copy();d=flow/(np.linalg.norm(flow,axis=1,keepdims=True)+1e-9);R=[];col=rng.integers(cols[0],cols[1],n);nn=nrm.copy();roll=rng.normal(size=n)*.35
        for k in range(seg+1):
            t=k/seg;side=np.cross(nn,d);side/=np.linalg.norm(side,axis=1,keepdims=True)+1e-9;side=side*np.cos(roll)[:,None]+nn*np.sin(roll)[:,None];w=width*(1-.35*t);R.append(np.stack([p-side*w[:,None]/2,p+side*w[:,None]/2],1));V_.append(None) if 0 else None
            d=d-np.array([0,sag/seg,0])+rng.normal(size=(n,3))*.06;p=p+d/np.linalg.norm(d,axis=1,keepdims=True)*(length/seg)[:,None]
            _,i=t_.query(p);nn=sn[i]/(np.linalg.norm(sn[i],axis=1,keepdims=True)+1e-9);h_=((p-skull['v'][i])*nn).sum(1);want=lift*(.35+.65*np.sin(min(1,(k+1)/seg*1.1)*np.pi*.75));p=p+nn*np.maximum(0,want-h_)[:,None]*.9;d=d-nn*(d*nn).sum(1,keepdims=True)*.6
        R=np.stack(R,1);V_.append(R.reshape(-1,3));q=R.reshape(-1,3)-c0;N_.append(q/np.linalg.norm(q,axis=1,keepdims=True))
        u=np.stack([col[:,None]/8+np.array([.004,.121])[None]]*(seg+1),1);v=np.broadcast_to(np.linspace(.01,.99,seg+1)[None,:,None],u.shape);U_.append(np.stack([u,v],-1).reshape(-1,2))
        for k in range(seg):
            o=b+np.arange(n)*(seg+1)*2+k*2;F_+=[np.stack([o,o+2,o+1],1),np.stack([o+1,o+2,o+3],1)]
    crease=lambda p,s,k=1.:(np.abs(cloud(p*[1,k,1],s,21))*-2+.5)+(np.abs(cloud(p*[1,k,1],s*.45,22))*-1+.25)
    def loop(c,w,mats,lift,n=300,sm=4):
        """once around the body in a slanted plane: where, and which way is out"""
        from scipy.ndimage import maximum_filter1d
        a=np.linspace(0,2*np.pi,n,endpoint=False);w=np.array(w,float);w/=np.linalg.norm(w);d=np.cos(a)[:,None]*np.array([0,0,1.])+np.sin(a)[:,None]*w;c=np.broadcast_to(np.array(c,float),d.shape);r_=((onto(c,d,mats,.6)-c)*d).sum(1)
        r_=gaussian_filter1d(maximum_filter1d(r_,2*sm+1,mode='wrap'),sm,mode='wrap')+lift;q=c+d*r_[:,None];return np.vstack([q,q[:1]]),np.vstack([d,d[:1]])
    def across(q,d):T=np.gradient(q,axis=0);u=np.cross(T,d);return u/(np.linalg.norm(u,axis=1,keepdims=True)+1e-9)
    def trunk(o):
        """what hangs over the shoulder stays there when the arm comes down"""
        WW=np.zeros((len(o['v']),len(J)));np.add.at(WW,(np.arange(len(WW))[:,None],o['j']),o['w'])
        for b_ in J:
            if 'Arm' in b_ or 'Hand' in b_:WW[:,J.index(b_)]=0
        WW[:,J.index('Spine2')]+=1e-3;j=np.argsort(-WW,1)[:,:4];w=np.take_along_axis(WW,j,1);o['j'],o['w']=j,w/w.sum(1,keepdims=True)
    def sling(mat,q,d,width,color,thick=.004):trunk(ribbon(mat,q,across(q,d),d,width,color,thick))
    def box(mat,c,x_,y_,z_,half,color,bone=None,k=.3):
        v,f=ball(1.,12);v=np.sign(v)*abs(v)**k*np.array(half);return put(mat,np.array(c)+v[:,:1]*x_+v[:,1:2]*y_+v[:,2:]*z_,f,color,bone,np.array(c))
    def round_(y0,n=72):
        """how far the head and its hair reach at this height, all around"""
        a=np.linspace(0,2*np.pi,n,endpoint=False);d=np.stack([np.sin(a),0*a,np.cos(a)],1);c=np.broadcast_to(np.array([0,y0,0.]),d.shape);q=((onto(c,d,('Hair','Skin'),.3)-c)*d).sum(1);return a,gaussian_filter1d(q,2,mode='wrap')+.007
    def rings(mat,rows,a,y0,color,bone='Head'):
        v,f=grid(np.stack([np.stack([r_*np.sin(a),y0+yy,r_*np.cos(a)],-1) for r_,yy in rows]),True);put(mat,v,f,color,bone,None);q=out[-1]
        if ((q['v']-[0,y0+.02,0])*q['n']).sum()<0:q['f']=q['f'][:,::-1];q['n']=-q['n']
    def lantern(c,r_=1.):
        for mat,prof in(('Bucklelamp',[(.0005,0),(.040,0),(.043,.008),(.041,.026),(.031,.036),(.026,.037)]),('Glass',[(.026,.036),(.035,.052),(.036,.072),(.030,.092),(.024,.098)]),('Bucklelamp',[(.022,.096),(.034,.098),(.034,.104),(.021,.116),(.024,.120),(.024,.126),(.012,.138),(.0005,.139)])):v,f=up([(u*r_,w_*r_) for u,w_ in prof],c);put(mat,v,f,[.16,.12,.07],'Hips',np.array(c)+[0,.05*r_,0])
        for k in range(4):
            a=k*np.pi/2+.4;v,f=tube(c+r_*np.array([[.041*np.cos(a),.026,.041*np.sin(a)],[.044*np.cos(a),.060,.044*np.sin(a)],[.038*np.cos(a),.099,.038*np.sin(a)]]),np.full(3,.0024),6);put('Bucklelamp',v,f,[.16,.12,.07],'Hips')
        t=np.linspace(0,np.pi,24);v,f=tube(c+r_*np.stack([.044*np.cos(t),.085+.085*np.sin(t),0*t],1),np.full(24,.0020),6);put('Bucklelamp',v,f,[.16,.12,.07],'Hips')
    Z,Y=np.array([0,0,1.]),np.array([0,1.,0]);X=np.array([1.,0,0])
    def vest():
        """a striped waistcoat, two points at the front"""
        open_=lambda p:(p[:,2]>0)&(p[:,1]>neck-.215+abs(p[:,0])*2.3)
        shell('Coatvest',lambda p:(p[:,1]>hip-.030-.045*np.exp(-((abs(p[:,0])-.045)/.035)**2)*(p[:,2]>0))&(abs(p[:,0])<sh-.040+.02*smooth(neck-.12,neck-.02,p[:,1])+.08*smooth(neck-.20,neck-.26,p[:,1]))&((p[:,1]<neck+.012)|(abs(p[:,0])>.10)&(p[:,1]<neck+.09))&~open_(p),lambda p:.019+0*p[:,0],[.1,.02,.02],1.3,lambda p:.004*crease(p,.06,.6))
        for k in range(5):q=onto(np.array([[.004,neck-.235-.052*k,0]]),Z,('Coatvest',),.4)[0];g=lathe([(.0005,.004),(.0060,.0035),(.0078,.002),(.0078,-.006)],14);put('Buttonvest',g[0]+q+[0,0,.003],g[1],[.25,.2,.12],None,q-[0,0,.02])
    def scout():
        """knives on a strap, a neckerchief, pouches"""
        q,d=loop([0,neck-.23,-.01],[-.50,.86,0],('Shirt','Coatvest'),.003);sling('Bracestrap',q,d,.052,[.05,.03,.018],.005);u=across(q,d)
        for k,i in enumerate((262,278,294,10,26)):
            i%=300;c=q[i]+d[i]*.010;n_=d[i];a=u[i]*np.sign(u[i][1]);a=a+.25*Y;a-=n_*(a@n_);a/=np.linalg.norm(a);b_=np.cross(a,n_)
            box('Braceloop',c,b_,a,n_,[.0135,.016,.006],[.05,.03,.018]);w=follow(c[None])
            v,f=tube(np.stack([c+a*t for t in np.linspace(.022,.098,14)]),.0078+.0016*np.sin(np.linspace(0,9,14)),12);put('Knifehilt',v,f,[.035,.022,.014],None,c+a*.06);put('Knifehilt',c+a*.1+ball(.0095,10)[0],ball(.0095,10)[1],[.2,.15,.07],None,c+a*.1)
            box('Knifeblade',c+a*.019,b_,a,n_,[.020,.0035,.0055],[.25,.24,.22]);t=np.linspace(0,1,12);w_=.0115*np.sqrt(np.clip(1-t**3,0,1))+.0004;R=np.stack([c-a*(-.016+.110*t[:,None])+b_*(w_*x1)[:,None]+n_*(.0028*z1) for x1,z1 in((-1,0),(0,1),(1,0),(0,-1))],1)
            v,f=grid(R,True);put('Knifeblade',v,f,[.34,.33,.31],None,c-a*.04)
            for o in out[-5:]:o['j'],o['w']=np.repeat(w[0],len(o['v']),0),np.repeat(w[1],len(o['v']),0)
        a=np.linspace(0,2*np.pi,160,endpoint=False);ft=smooth(.2,1,np.cos(a));p=np.stack([.074*np.sin(a),neck+.022-.052*ft+.003*np.sin(a*5),(.076+.012*ft)*np.cos(a)-.012],1);p=np.vstack([p,p[:1]]);v,f=tube(p,np.full(161,.017),20);ph=np.tile(np.arange(20)/20*2*np.pi,161);c=np.repeat(p,20,0);al=np.repeat(np.arange(161),20)/161*2*np.pi;v=c+(v-c)*(1+.16*np.sin(ph*4+al*3)+.07*np.sin(al*17+ph))[:,None];add('Scarf',(v,f),{'Neck':.55,'Spine2':.45},[.2,.02,.02]);o=out[-1]
        if ((o['v']-c)*o['n']).sum()<0:o['f']=o['f'][:,::-1];o['n']=-o['n']
        kn=p[0]+[0,-.010,.014];v,f=ball(.019,16);put('Scarf',v*[1.1,.9,.8]*(1+.10*np.sin(v[:,:1]*260))+kn,f,[.2,.02,.02],'Spine2',kn)
        for s,l in((-1,.125),(1,.155)):
            t=np.linspace(0,1,40)[:,None];u_=np.linspace(-1,1,16)[None];g=np.stack([kn[0]+s*(.008+.045*t)+u_*(.008+.030*np.sin(t*2.6)),kn[1]-l*t*(1-.10*abs(u_)),0*t*u_],-1);r_=onto(g.reshape(-1,3),Z,('Shirt','Coatvest','Skin','Brace'),.4).reshape(40,16,3);r_[:,:,2]=gaussian_filter(maximum_filter(r_[:,:,2],(9,7)),(5,2))+.009+.005*np.sin(u_*5+t*3)+(kn[2]-r_[:,:,2].max()+.0)*0+.012*(1-smooth(0,.25,t));v,f=grid(r_,False);n=normals(v,f);put('Scarf',v,f if n[:,2].mean()>0 else f[:,::-1],[.2,.02,.02])
        for a,w_,h_ in((1.05,.034,.045),(1.62,.030,.040),(-.95,.040,.050),(-1.75,.032,.042)):pouch(a,w_,h_)
    def pouch(a,w_,h_,y=-.012):
        n_=np.array([np.sin(a),0,np.cos(a)]);b_=np.array([np.cos(a),0,-np.sin(a)]);q=onto(np.array([[0,hip+y+.03,0]]),n_,('Belt','Apron','Denim'),.45)[0]+n_*.016-Y*.03
        box('Strappouch',q,b_,Y,n_,[w_,h_,.019],[.055,.033,.02],'Hips',.36);box('Strappouch',q+Y*h_*.48+n_*.003,b_,Y,n_,[w_*1.05,h_*.55,.020],[.055,.033,.02],'Hips',.3);v,f=ball(.0058,10);put('Bucklestud',v+q+n_*.024+Y*(h_*.08),f,[.3,.24,.13],'Hips',q)
    def gunner():
        """a cape over the coat, wrapped arms, a lantern and keys, a hat and the end of a cigar"""
        shell('Wrap',lambda p:(abs(p[:,0])>wrist-.13)&(abs(p[:,0])<wrist+.022),lambda p:.0105+0*p[:,0],[.28,.24,.17],.8,lambda p:.0028*np.sin(abs(p[:,0])*330+np.arctan2(p[:,1]-neck+.05,p[:,2]+.03)*1.+.8*cloud(p,.03,5)))
        a=.62;n_=np.array([np.sin(a),0,np.cos(a)]);q=onto(np.array([[0,hip-.10,0]]),n_,('Coat','Apron','Belt'),.5)[0]+n_*.050;lantern(np.array([q[0],hip-.175,q[2]]),1.12);h_=np.array([q[0],hip-.175+.19,q[2]]);e=onto(np.array([[0,hip+.035,0]]),n_,('Belt',),.5)[0]+n_*.006;v,f=tube(np.linspace(h_,e,6),np.full(6,.004),8);put('Strapring',v,f,[.05,.03,.02],'Hips')
        a=-.55;n_=np.array([np.sin(a),0,np.cos(a)]);b_=np.array([np.cos(a),0,-np.sin(a)]);q=onto(np.array([[0,hip-.01,0]]),n_,('Belt','Apron'),.5)[0]+n_*.012;t=np.linspace(0,2*np.pi,40);v,f=tube(q+np.cos(t)[:,None]*b_*.030+np.sin(t)[:,None]*Y*.030,np.full(40,.0026),8);put('Bucklering',v,f,[.2,.16,.1],'Hips')
        for k in range(4):
            g_=-.5+.33*k;dn=-Y*np.cos(g_)+b_*np.sin(g_);o_=q+dn*.030+n_*.003*k;v,f=tube(o_+np.linspace(0,.062,8)[:,None]*dn,np.full(8,.0030),7);put('Bucklekey',v,f,[.2,.16,.1],'Hips');sd=np.cross(dn,n_);box('Bucklekey',o_+dn*.054+sd*.008,sd,dn,n_,[.008,.007,.002],[.2,.16,.1],'Hips')
        # the hat: wide, battered, its brim hanging
        hy=e_[1]+.050;a,r0=round_(hy);wob=.010*np.sin(a*3+1)+.007*np.sin(a*5+2);br=r0+.088+.010*np.sin(a*2+.5)+.004*np.sin(a*9);dr=-.016-.016*np.cos(2*a+.3)*-1+wob;rows=[(r0+.001,0*a+.004),(r0+.045,.3*dr+.0),(br,dr-.003),(br+.003,dr),(br,dr+.004),(r0+.045,.3*dr+.007),(r0+.006,0*a+.010),(r0+.006,0*a+.035),(r0+.001,0*a+.060+.004*np.sin(a*3))]
        for k,h_ in((.93,.082),(.80,.100),(.58,.104),(.34,.092),(.12,.088),(.004,.088)):rows.append((r0*k*(1+.05*np.sin(a*2+1)*(k<.9)),h_+.010*np.abs(np.sin(a))*(k<.85)*k-.006*np.cos(a)*k+0*a))
        rings('Hat',rows,a,hy,[.05,.035,.022]);rings('Strapband',[(r0+.0075,0*a+.011),(r0+.0105,0*a+.014),(r0+.0100,0*a+.034),(r0+.0060,0*a+.037)],a,hy,[.025,.017,.012])
        c=np.array([.018,mo-.001,0.]);c=onto(c[None],Z,('Skin',),.4)[0]-[0,0,.006];dr=np.array([.38,-.16,.9]);dr/=np.linalg.norm(dr);v,f=tube(c+np.linspace(0,.046,10)[:,None]*dr,np.r_[np.full(8,.0062),.0060,.0045],12);put('Cigar',v,f,[.10,.055,.028],'Head');v,f=ball(.0056,10);put('Ash',v*[1,1,1.]+c+dr*.047,f,[.05,.042,.036],'Head',c+dr*.047)
    def engineer():
        """a rope over his shoulder, pads on his knees, gauntlets, a helmet with a lamp"""
        for s in(-1,1):q,d=loop([0,neck-.20,-.01],[s*.42,.9,0],('Shirt',),.003);sling('Bracestrap',q,d,.034,[.05,.03,.018],.004)
        w=np.array([.50,.866,0]);sd=np.array([.866,-.50,0])
        for k in range(5):
            q,d=loop(np.array([0,neck-.23,-.01])+sd*(-.040+.021*k),w,('Shirt','Apron','Brace'),.009+.006*(k%2),600,9);q=q+d*(.004*np.sin(np.linspace(0,2*np.pi,601)*(2+k%3)+k))[:,None]+sd*(.006*np.sin(np.linspace(0,2*np.pi,601)*(1+k%2)+k*2))[:,None]
            u_=across(q,d);m_=18;ph=np.linspace(0,2*np.pi,m_,endpoint=False);al=np.linspace(0,1,601)[:,None]*2*np.pi;r_=.0100*(1+.17*np.abs(np.sin(1.5*ph[None]-al*34)));v,f=grid(q[:,None]+(r_*np.cos(ph))[:,:,None]*d[:,None]+(r_*np.sin(ph))[:,:,None]*u_[:,None],True);put('Rope',v,f,[.2,.15,.09]);o=out[-1];trunk(o)
            if ((o['v']-np.repeat(q,m_,0))*o['n']).sum()<0:o['f']=o['f'][:,::-1];o['n']=-o['n']
        rr=lambda p:np.sqrt(((abs(p[:,0])-.1)/.066)**2+((p[:,1]-knee-.012)/.088)**2)
        shell('Pad',lambda p:(p[:,2]>.0)&(rr(p)<1)&(p[:,1]<hip),lambda p:.044+.016*np.clip(1-rr(p)**2,0,1)+.005*(abs(rr(p)-.80)<.10),[.08,.05,.03],1.6)
        for h_ in(-.045,.055):shell('Strapknee',lambda p:(abs(p[:,1]-knee-h_)<.013)&((rr(p)>.95)|(p[:,2]<0)),lambda p:.041+0*p[:,0],[.05,.03,.018],1.2)
        shell('Glovecuff',lambda p:(abs(p[:,0])>wrist-.095)&(abs(p[:,0])<wrist+.010),lambda p:.011+.013*smooth(wrist-.015,wrist-.09,abs(p[:,0])),[.06,.036,.02],1.2,lambda p:.004*crease(p,.04))
        for a in(-1.15,-1.5):
            n_=np.array([np.sin(a),0,np.cos(a)]);q=onto(np.array([[0,hip-.02,0]]),n_,('Belt','Apron','Denim'),.45)[0]+n_*.026;v,f=up([(.0005,-.062),(.022,-.062),(.025,-.055),(.025,.040),(.021,.050),(.011,.055),(.011,.068),(.0005,.069)],q);put('Bucklecan',v,f,[.12,.10,.065],'Hips',q)
            for y_ in(-.035,.025):v,f=up([(.0245,y_-.008),(.0275,y_-.007),(.0275,y_+.007),(.0245,y_+.008)],q);put('Strapcan',v,f,[.05,.03,.018],'Hips',q)
        pouch(1.35,.042,.052);pouch(-2.3,.036,.046)
        # the helmet: dented, a brim, a ridge, the lamp on the front
        hy=e_[1]+.046;a,r0=round_(hy);r0=r0+.004;dent=lambda h_:1-.045*np.exp(-((a-1.0)/.35)**2-((h_-.05)/.03)**2)-.05*np.exp(-((a-4.4)/.4)**2-((h_-.07)/.03)**2);front=.5+.5*np.cos(a);br=r0+.022+.014*front+.010*(.5-.5*np.cos(a));dr=-.010-.006*np.cos(2*a);rows=[(r0+.001,0*a+.002),(br,dr-.0015),(br+.002,dr+.001),(br,dr+.0035),(r0+.006,0*a+.008)]
        for t in np.linspace(.12,.999,12):h_=.008+.096*np.sin(t*np.pi/2);rows.append(((r0+.005)*np.cos(t*np.pi/2)**.72*dent(h_),h_+0*a))
        rings('Hat',rows,a,hy,[.09,.075,.05]);rings('Strapband',[(r0+.0065,0*a+.009),(r0+.0095,0*a+.011),(r0+.0085,0*a+.027),(r0+.0045,0*a+.029)],a,hy,[.03,.02,.014])
        t=np.linspace(-.1,np.pi+.1,50);rf,rb=r0[0]+.006,r0[36]+.006;zz=np.where(np.cos(t)>0,rf,rb)*np.sign(np.cos(t))*abs(np.cos(t))**.72;v,f=tube(np.stack([0*t,hy+.010+.096*np.clip(np.sin(t),0,1),zz],1),np.full(50,.0062),10);put('Hat',v,f,[.09,.075,.05],'Head')
        c=np.array([0,hy+.046,r0[0]*.93]);g=lathe([(.0005,-.02),(.020,-.02),(.021,.014),(.031,.022),(.033,.030),(.031,.032),(.024,.026),(.010,.020)],30);put('Bucklelamp',g[0]+c,g[1],[.30,.22,.10],'Head',None);g=lathe([(.0270,.0285),(.018,.0300),(.0005,.0320)],24);put('Glass',g[0]+c,g[1],[1,.8,.4],'Head',c-Z*.05);box('Bucklelamp',c-Y*.030+Z*.002,X,Y,Z,[.013,.014,.012],[.25,.19,.09],'Head',.5)
    ps=[p for p in ps if not p['name'].startswith('Base')]
    M=MEN[name];elbow=W['LeftForeArm'][0];rolled=name in('scout','engineer');coat=name in('rifleman','gunner')
    # years and no sleep: lines on the forehead, bags under the eyes, hollow cheeks, folds beside the mouth
    ev=np.vstack([p['v'] for p in ps if p['name'].startswith('Eye')]);e_=ev[ev[:,0]>0].mean(0);mo=np.vstack([p['v'] for p in ps if p['name'].startswith('Teeth')])[:,1].mean();x,y,z=V.T;ax=abs(x);fr=smooth(e_[2]-.05,e_[2]-.02,z);FACE.update(x=e_[0],y=e_[1],z=e_[2],m=mo)
    ps=[p for p in ps if not p['name'].startswith(('Gum','Teeth'))]
    g=lambda u,v,a,b:np.exp(-(u/a)**2-(v/b)**2)
    def harder(v,lash=False):
        x,y,z=v.T;ax=abs(x);sx=np.sign(x);fr=smooth(e_[2]-.06,e_[2]-.02,z)*smooth(mo-.07,mo-.05,y);o=np.zeros_like(v,dtype=float);u=y-e_[1]
        # the lids half down, heavy brow low over the eyes
        lid=np.exp(-((ax-e_[0])/.019)**4);o[:,1]-=.0036*lid*np.exp(-((u-.007)/.006)**2);o[:,1]+=.0017*lid*np.exp(-((u+.007)/.005)**2)
        if not lash:
            o[:,1]-=.0045*np.exp(-((ax-.026)/.022)**4)*np.exp(-((u-.022)/.010)**2);o[:,2]+=M['brow']*np.exp(-((ax-.024)/.024)**4)*np.exp(-((u-.019)/.008)**2)
            # a strong nose with a bump, cheekbones, hollow cheeks, a square jaw and chin
            o[:,2]+=M['bump']*np.exp(-(ax/.009)**2)*np.exp(-((u+.022)/.013)**2);o[:,0]-=sx*M['nose']*np.exp(-((ax-.014)/.006)**2)*np.exp(-((u+.040)/.010)**2)
            for a_,cx,cy,rx,ry in((M['cheek'],.055,e_[1]-.024,.015,.010),(M['hollow'],.050,mo+.020,.014,.019),(M['jaw'],.056,mo-.018,.018,.018),(M['temple'],.066,e_[1]+.030,.018,.02)):o[:,0]+=sx*a_*np.exp(-((ax-cx)/rx)**2-((y-cy)/ry)**2)
            o[:,2]+=.0040*np.exp(-(x/.020)**2-((y-mo+.036)/.012)**2)
            # a long narrow face, the eyes deep in it
            low=smooth(e_[1]-.02,mo-.02,y);o[:,1]-=M['long']*low;o[:,0]-=x*M['narrow']*smooth(e_[1]+.05,e_[1]-.03,y)*(1-.5*low)
            o[:,2]-=.0030*np.exp(-((ax-e_[0]-.002)/.020)**4)*np.exp(-((u+.006)/.016)**2)*(np.hypot(ax-e_[0],u*1.6)>.0135);o[:,2]+=.0030*np.exp(-(ax/.007)**2)*np.exp(-((u+.006)/.014)**2)
            # thin lips, the corners down
            m_=np.exp(-((ax)/.030)**4)*np.exp(-((y-mo)/.011)**2);o[:,1]-=(y-mo)*.34*m_+.0022*np.exp(-((ax-.024)/.008)**2)*np.exp(-((y-mo)/.009)**2);o[:,2]-=.0016*m_
        return v+o*fr[:,None]
    V=harder(V.astype(float));mo-=M['long']*.9;FACE['m']=mo;x,y,z=V.T;ax=abs(x);skin['v']=V
    for p in ps:
        if p['name'].startswith('Lash'):p['v']=harder(p['v'].astype(float),True).astype(np.float32)
    d=-.0016*np.maximum(0,np.sin((y-e_[1])*520+ax*18))*smooth(e_[1]+.03,e_[1]+.04,y)*smooth(e_[1]+.075,e_[1]+.06,y)*smooth(.055,.02,ax)
    d+=.0016*g(ax-e_[0],y-e_[1]+.019,.014,.005)-.0022*g(ax-e_[0],y-e_[1]+.027,.016,.003)-.0045*g(ax-.05,y-mo-.018,.014,.022)-.0028*np.exp(-((ax-.022-.35*(mo+.035-y))/.0035)**2)*smooth(mo-.012,mo,y)*smooth(mo+.04,mo+.03,y)
    d-=.0022*np.exp(-((ax-.0065-.1*(y-e_[1]-.018))/.0018)**2)*np.exp(-((y-e_[1]-.020)/.009)**2)
    skin['v']=(V+skin['n']*(d*fr*M['old'])[:,None]).astype(np.float32);skin['n']=None
    vv,inv=np.unique(np.round(skin['v']*2e5).astype(np.int64),axis=0,return_inverse=True)[0:2];inv=inv.ravel();n_=np.zeros((len(vv),3));c_=np.cross(skin['v'][skin['f'][:,1]]-skin['v'][skin['f'][:,0]],skin['v'][skin['f'][:,2]]-skin['v'][skin['f'][:,0]])
    for c in range(3):np.add.at(n_,inv[skin['f'][:,c]],c_)
    skin['n']=(n_/(np.linalg.norm(n_,axis=1,keepdims=True)+1e-12))[inv]
    k_=((V[:,1]>neck-.13)&(ax<.12)|(ax>(elbow if rolled else wrist)-.05)|(name=='scout')&(V[:,1]<knee)&(V[:,1]>ank+.1));skin['f']=skin['f'][k_[skin['f']].all(1)]
    # flannel shirt, sleeves and all, open at the collar
    vee=lambda p:(p[:,1]>neck-(.10 if name in('rifleman','scout') else .045)+abs(p[:,0])*1.9)&(p[:,2]>0)
    shell('Shirt',lambda p:(p[:,1]>hip-.06)&((p[:,1]<neck+.022)|(abs(p[:,0])>.10)&(p[:,1]<neck+.09))&(abs(p[:,0])<(elbow if rolled else wrist+.004))&(rolled|(abs(p[:,0])<sh-.02)|(name=='rifleman')&(abs(p[:,0])>wrist-.05))&~vee(p),lambda p:.008+0*p[:,0],[.2,.03,.025],.8,lambda p:.006*crease(p,.05,.6))
    if rolled:shell('Shirtroll',lambda p:(abs(p[:,0])>elbow-.050)&(abs(p[:,0])<elbow+.012),lambda p:.019+.003*np.sin(abs(p[:,0])*210),[.2,.18,.14],1.,lambda p:.004*crease(p,.04))
    # trousers, far too wide, bunched over the boots
    torn=lambda p:0. if name!='scout' else .05+.17*np.clip(cloud(p*[1,0,1],.021,77)*1.5+.5,0,1)*np.where(p[:,0]>0,1,.55)
    leg=lambda p:smooth(hip-.02,hip-.2,p[:,1])
    shell('Denim',lambda p:(p[:,1]<hip+.055)&(p[:,1]>ank+.085+torn(p))&(abs(p[:,0])<.35),lambda p:.014+.012*leg(p)+.010*smooth(ank+.3,ank+.12,p[:,1]),[.1,.09,.075],1.6,
        lambda p:(.012*crease(p,.07,1.3)+.008*np.sin(p[:,1]*95+4*np.sin(p[:,0]*30+p[:,2]*25))*smooth(ank+.3,ank+.13,p[:,1])+.006*np.sin(p[:,1]*80+3*np.sin(p[:,0]*40))*np.exp(-((p[:,1]-knee)/.07)**2))*smooth(hip+.05,hip-.06,p[:,1]),rag=name=='scout')
    # boots: the foot without its toes, a thick sole, laces
    def boot(v,v0):
        v=v.copy();v[:,1]=np.maximum(v[:,1],.016);return v
    shell('Boot',lambda p:(p[:,1]<ank+.17)&(abs(p[:,0])<.4),lambda p:.012+.005*smooth(ank+.14,ank+.17,p[:,1]),[.045,.03,.02],2.2,lambda p:.005*crease(p,.05)*smooth(.03,.08,p[:,1]),boot)
    for s in(-1,1):
        b=out[-1 if s==-1 else [o['name'] for o in out].index('Boot')]['v'] if s==-1 else [o for o in out if o['name']=='Boot'][0]['v'];b=b[b[:,0]*s>0];lo=b[b[:,1]<.07];c=(lo.max(0)+lo.min(0))/2
        a=np.linspace(0,2*np.pi,72,endpoint=False);R=np.array([np.abs((lo[:,[0,2]]-c[[0,2]])@np.array([np.cos(t),np.sin(t)])*(((lo[:,[0,2]]-c[[0,2]])@np.array([np.cos(t),np.sin(t)]))>0)).max() for t in a]);R=gaussian_filter1d(R,2,mode='wrap')*.93+.006
        ring=lambda k,y:np.stack([c[0]+R*k*np.cos(a),np.full(72,y),c[2]+R*k*np.sin(a)],1);heel=lambda y:y
        v,f=grid(np.stack([ring(.01,.0),ring(.97,.0),ring(1.0,.004),ring(1.0,.022),ring(.95,.026),ring(.9,.026)]),True);put('Sole',v,f,[.02,.016,.013],s>0 and 'LeftFoot' or 'RightFoot',np.array([c[0],.013,c[2]]))
        for k in range(7):
            yy=ank+.13-.021*k;t=np.linspace(-1,1,14);zz=W['LeftFoot'][2]+.10+max(0,k-3)*.022
            p=np.stack([s*abs(W['LeftFoot'][0])+t*.026,np.full(14,yy)+.008*t*(-1)**k,np.full(14,0.)],1);d_=np.broadcast_to(np.array([0,.45 if k>3 else .12,1.])/np.hypot(.45 if k>3 else .12,1),p.shape)
            q=onto(p,d_,('Boot',),.35);v,f=tube(q+d_*.002,np.full(14,.0026),8);put('Lace',v,f,[.10,.085,.06],s>0 and 'LeftFoot' or 'RightFoot')
    if name=='rifleman':
        # braces and the belt
        for s in(-1,1):
            t=np.linspace(0,1,60);yy=hip+.05+t*(neck-.035-hip-.05);p=np.stack([s*(.075+.012*np.sin(t*3)),yy,0*t],1);q=onto(p,np.array([0,0,1.]),('Shirt',));q[:,2]=gaussian_filter1d(q[:,2],3);ribbon('Brace',q+[0,0,.002],np.array([1.,0,0]),np.array([0,0,1.]),.03,[.12,.07,.035])
            v,f=grid(np.array([[[q[14,0]+a_*.02,q[14,1]+b_*.018,q[14,2]+.006+c_] for a_,b_ in((-1,-1),(1,-1),(1,1),(-1,1))] for c_ in(0,.004)]),True);put('Bucklebrace',v,f,[.3,.24,.13])
    if name in('gunner','engineer'):     # the leather apron, a bib and all
        shell('Apron',lambda p:(p[:,2]>0)&(p[:,1]>hip-.01)&(p[:,1]<neck-(.075 if name=='gunner' else .095))&(abs(p[:,0])<.118+.05*smooth(neck-.2,hip+.05,p[:,1])),lambda p:.021+0*p[:,0],[.07,.045,.025],1.6,lambda p:.006*crease(p,.07,.7))
        drape('Apron',hip+.045,knee+(.02 if name=='gunner' else .13),(-1.12,1.12),[.07,.045,.025],over=('Denim','Apron'),off=.004,flare=.045,folds=(5,.007),rag=.05)
    if name=='scout':vest()
    drape('Belt',hip+.058,hip+.018,(-np.pi,np.pi),[.05,.03,.018],over=('Denim','Shirt','Apron','Coatvest'),off=.004+.006*(name in('gunner','engineer')),flare=0,folds=(1,0),rag=0);q=onto(np.array([[0,hip+.038,0]]),np.array([0,0,1.]),('Belt',))[0]
    a=np.linspace(0,2*np.pi,5)[:4]+np.pi/4;v,f=tube(np.array([q+[.032*np.cos(t)*1.1,.027*np.sin(t),.003] for t in np.linspace(0,2*np.pi,33)+np.pi/4]),np.full(33,.0035),8);put('Bucklebelt',v,f,[.35,.27,.14],'Hips')
    if coat:
        # the greatcoat: a size too big, hanging open
        wide=.035*(name=='gunner')
        gap=lambda p:(p[:,2]>-.02)&(abs(p[:,0])<.072+wide+.05*smooth(hip,neck,p[:,1]))
        cw=lambda p:.026-.004*smooth(sh-.06,sh+.06,abs(p[:,0]))+.010*smooth(wrist-.14,wrist-.05,abs(p[:,0]))
        shell('Coat',lambda p:(p[:,1]>hip-.04)&((p[:,1]<neck+.030+.03*smooth(.0,-.05,p[:,2]))|(abs(p[:,0])>.095)&(p[:,1]<neck+.09))&(abs(p[:,0])<wrist-.004-2.2*wide)&~gap(p)&((np.hypot(p[:,0]/1.08,p[:,2]+.022)>.108)|(p[:,1]<neck-.06)),cw,[.085,.078,.05],2.2,
            lambda p:.009*crease(p,.11,.6)+.0045*np.sin(abs(p[:,0])*85+5*cloud(p,.06,24)*3+3*np.sin(p[:,1]*40+p[:,2]*30))+.0035*crease(p,.045,.7)*smooth(sh+.12,sh+.22,abs(p[:,0])))
        drape('Coatskirt',hip+.02,.40-2*wide,(.34+4*wide,2*np.pi-.34-4*wide),[.085,.078,.05],over=('Denim','Coat','Apron'),off=.003,flare=.06,folds=(9,.013),rag=.02)
        # turned over at the front, and the collar
        for s in(-1,1) if name=='rifleman' else():
            t=np.linspace(0,1,70)[:,None];yy=hip+.06+t*(neck-.01-hip-.06);w=.02+.055*smooth(.25,.8,t)*smooth(1.02,.9,t)+.01;u=np.linspace(0,1,10)[None]
            xx=s*(.075+wide+.045*smooth(.0,1,t)+w*u);p=np.stack([xx,yy*np.ones_like(u)-.03*u*smooth(.7,.8,t),0*xx],-1).reshape(-1,3);q=onto(p,np.array([0,0,1.]),('Coat','Shirt','Apron'),.4);q=q.reshape(70,10,3);q[:,:,2]=gaussian_filter(maximum_filter(q[:,:,2],(5,5)),(2,1));q[:,:,2]=np.maximum.accumulate(q[:,::-1,2],1)[:,::-1]*.35+q[:,:,2]*.65;q[:,:,2]+=.007+.006*np.sin(u*np.pi);v,f=grid(q,False)
            n=normals(v,f);f=f if n[:,2].mean()>0 else f[:,::-1];put('Coatlapel',v,f,[.1,.09,.058])
        if name=='gunner':
            gp=lambda p:(p[:,2]>-.02)&(abs(p[:,0])<.112+.015*smooth(neck-.2,neck,p[:,1]))
            shell('Coatcape',lambda p:(p[:,1]>neck-.165-.02*np.sin(p[:,0]*20))&((p[:,1]<neck+.025)|(abs(p[:,0])>.10)&(p[:,1]<neck+.10))&(abs(p[:,0])<sh+.075)&~gp(p),lambda p:.052+.006*smooth(neck-.02,neck-.15,p[:,1]),[.06,.045,.03],2.2,lambda p:.005*crease(p,.10,.6))
        a=np.linspace(.80,2*np.pi-.80,130);m_=9;k_=16;dn=np.array([0,1.,0]);R0=.120
        def ground(rr):
            p=np.stack([rr*1.08*np.sin(a),np.full(130,neck-.02),rr*np.cos(a)-.022],1);y=onto(p,dn,('Coat','Shirt'),.3)[:,1];y=np.where(y<neck-.30,np.nan,y);i=np.arange(130);ok=np.isfinite(y);y=np.interp(i,i[ok],y[ok]);return gaussian_filter1d(maximum_filter(y,5),3)
        g0=ground(R0);peak=np.maximum(neck+.062+.012*np.cos(a+np.pi),g0+.045);rows=[]
        for t in np.linspace(0,1,m_):rr=R0+.006*t;rows.append((np.full(130,rr),g0-.012+(peak-g0+.012)*t))
        leaf=.062+.022*smooth(1.7,.8,np.minimum(a,2*np.pi-a))
        for t in np.linspace(0,1,k_)[1:]:
            rr=R0+.006+.010*np.sin(min(t*3,1)*np.pi/2)+leaf*t;gr=np.array([0.]*130);p=np.stack([rr*1.08*np.sin(a),np.full(130,neck-.02),rr*np.cos(a)-.022],1);y=onto(p,dn,('Coat','Shirt'),.3)[:,1];ok=y>neck-.25;i=np.arange(130);gr=gaussian_filter1d(np.interp(i,i[ok],y[ok]),3);rows.append((rr,np.maximum(peak+(gr+.014-peak)*t**.8,gr+.014)))
        v,f=grid(np.stack([np.stack([rr*1.08*np.sin(a),yy+.002*np.sin(a*9),rr*np.cos(a)-.022],-1) for rr,yy in rows]),False);add('Coatcollar',(v,f),'Spine2',[.1,.09,.058],np.array([0,neck-.1,-.02]));out[-1]['j'],out[-1]['w']=follow(v)
        for s in(-1,1):       # flaps of the pockets, straps on the shoulders, buttons
            a=np.linspace(s*.75,s*1.25,16);p=np.stack([np.sin(a)*0,np.full(16,hip-.07),0*a],1);dr=np.stack([np.sin(a),0*a,np.cos(a)],1);rows=[onto(p+[0,-.07*k/5,0],dr,('Coatskirt',),.45)+dr*.006 for k in range(6)];v,f=grid(np.stack(rows),False);n=normals(v,f);f=f if (n*np.tile(dr,(6,1))).sum(1).mean()>0 else f[:,::-1];put('Coatflap',v,f,[.1,.09,.058],'Hips')
            if name=='rifleman':t=np.linspace(.62,1,20);p=np.stack([s*(.085+t*(sh-.05)),np.full(20,neck-.02),np.full(20,-.022)],1);q=onto(p,np.array([0,1.,0]),('Coat',),.3);ribbon('Coatstrap',q+[0,.003,0],np.array([0,0,1.]),np.array([0,1.,0]),.042,[.1,.09,.058],.004)
            for k in range(4):
                yy=hip+.10+.085*k;q=onto(np.array([[s*(.135+wide+.02*k/3),yy,0]]),np.array([0,0,1.]),('Coat',),.4)[0];q2=onto(np.array([[s*(.145+wide+.02*k/3),yy,0]]),np.array([0,0,1.]),('Coat',),.4)[0];yaw=np.clip(np.arctan2(q[2]-q2[2],abs(q2[0]-q[0])),0,.45)*s;g=lathe([(.0005,.0045),(.0035,.0035),(.0070,.0048),(.0098,.0035),(.0098,-.009)],14);put('Buttoncoat',h['turn'](g[0],-yaw)+q+[0,0,.005],g[1],[.20,.15,.075],None,q-[0,0,.02])
    if name=='rifleman':
        # the scarf his kid knitted: twice around, one end down the front
        for k in range(2):
            a=np.linspace(0,2*np.pi,180,endpoint=False);tl=.35*(1 if k else -1);p=np.stack([(.078+.009*k)*np.sin(a),neck+.03-.028*k+.02*tl*np.sin(a)-.030*smooth(.3,1,np.cos(a)),(.080+.014*k*smooth(-.2,.6,np.cos(a)))*np.cos(a)-.012],1);p=np.vstack([p,p[:1]]);r=.0215+.0025*np.sin(np.linspace(0,1,181)*2*np.pi*3+k)
            v,f=tube(p,r,22);ph=np.tile(np.arange(22)/22*2*np.pi,181);al=np.repeat(np.arange(181),22)/181*2*np.pi;c=np.repeat(p,22,0);v=c+(v-c)*(1+.11*np.sign(np.sin(ph*9))*np.abs(np.sin(al*62)))[:,None];add('Scarf',(v,f),{'Neck':.55,'Spine2':.45},[.2,.025,.022]);q=out[-1]
            if ((q['v']-c)*q['n']).sum()<0:q['f']=q['f'][:,::-1];q['n']=-q['n']
        t=np.linspace(0,1,120);p=np.stack([.05+.018*np.sin(t*2.5),neck-.01-t*(neck-.01-hip-.10),0*t],1);u=np.linspace(-1,1,26);P2=np.stack([p[:,0:1]+u*.045*(1+.1*np.sin(t*9))[:,None],p[:,1:2]*np.ones(26),np.zeros((120,26))],-1);q=onto(P2.reshape(-1,3),np.array([0,0,1.]),('Shirt','Brace','Coat'),.4).reshape(120,26,3)
        q[:,:,2]=gaussian_filter(maximum_filter(q[:,:,2],(11,9)),(6,4))+.014+.004*np.sin(u*6)+.0028*np.abs(np.sin(u*26))*np.sign(np.sin(t*330))[:,None]+.02*(1-smooth(0,.12,t))[:,None];v,f=grid(q,False);n=normals(v,f);put('Scarf',v,f if n[:,2].mean()>0 else f[:,::-1],[.2,.025,.022])
        for k in range(11):
            e=q[-1,int(1+k*2.35)];pth=np.array([e,e+[.001,-.018,.003],e+[.003*np.sin(k*3),-.045,.002]]);v,f=tube(pth,np.array([.004,.0032,.002]),6);put('Scarf',v,f,[.2,.025,.022])
        # two tags on a chain
        t=np.linspace(-1,1,31);p=np.stack([t*.062*(1-.35*(1-abs(t))),neck-.02-.135*(1-abs(t)**1.4),0*t],1);p=onto(p,np.array([0,0,1.]),('Skin','Shirt'),.4);p[:,2]=gaussian_filter1d(p[:,2],2)+.003;v,f=tube(p,np.full(31,.0016),4);put('Tagchain',v,f,[.16,.155,.14])
        for k in(0,1):
            a=np.linspace(0,2*np.pi,24,endpoint=False);c=p[15]+[-.006+.011*k,-.024-.004*k,.003+.003*k];v=np.vstack([c+np.stack([.0125*np.sign(np.cos(a))*abs(np.cos(a))**.6,.022*np.sign(np.sin(a))*abs(np.sin(a))**.8,0*a+z_],1) for z_ in(0,.002)]);v=np.vstack([v,c+[0,0,.0026]]);f=[[i,(i+1)%24,24+i] for i in range(24)]+[[(i+1)%24,24+(i+1)%24,24+i] for i in range(24)]+[[24+i,24+(i+1)%24,48] for i in range(24)];put('Tag',v,np.array(f),[.20,.195,.18],None,c)
    if name!='rifleman':dict(scout=scout,gunner=gunner,engineer=engineer)[name]()
    hp=clean(ps,e_);hv=hp['v'].astype(float);hn=hp['n'].astype(float);c0=np.array([0,e_[1]+.01,-.015]);ok=np.unique(hp['f']);ok=ok[(hn[ok]*(hv[ok]-c0)).sum(1)>0];al=dict(v=np.vstack([hv[ok],skin['v'][(skin['v'][:,1]>neck+.03)&(abs(skin['v'][:,0])<.12)]]),n=np.vstack([hn[ok],skin['n'][(skin['v'][:,1]>neck+.03)&(abs(skin['v'][:,0])<.12)]]))
    def grow(n,pick,flow,L,w,lift,**k):
        i=ok[pick(hv[ok])];i=i[rng.integers(len(i),size=n)];o=hv[i]-hn[i]*.002;cards(o,hn[i],flow(o)+rng.normal(size=(n,3))*.22,L*(.75+.5*rng.random(n)),w*(.7+.6*rng.random(n)),lift*(.5+rng.random(n)),c0,al,**k)
    if name=='rifleman':
        part=.050;y0=e_[1]
        # short at the sides and the back, longer on top, swept over from the parting, a few strands on the forehead
        grow(210,lambda p:p[:,1]<y0+.075,lambda p:np.stack([0*p[:,0],-1+0*p[:,0],np.where(p[:,2]>0,-.7,-.15)],1),.030,.014,.005,seg=3)
        top=lambda p:np.stack([np.where(p[:,0]>part,1.,-1.),.1+0*p[:,0],np.where(p[:,2]>.03,.55,-.45)],1)
        grow(330,lambda p:p[:,1]>y0+.055,top,.066,.016,.011,seg=5);grow(120,lambda p:p[:,1]>y0+.075,top,.060,.012,.014,seg=5)
        grow(46,lambda p:(p[:,2]>.055)&(p[:,1]>y0+.05),lambda p:np.stack([np.where(p[:,0]>part,.5,-.6),-.3+0*p[:,0],1+0*p[:,0]],1),.058,.011,.012,seg=5,sag=1.3)
    y0=e_[1]
    down=lambda p:np.stack([0*p[:,0],-1+0*p[:,0],np.where(p[:,2]>0,-.7,-.15)],1)
    if name=='scout':      # black, uncut for half a year, falling to both sides
        grow(260,lambda p:p[:,1]<y0+.085,down,.050,.013,.009,seg=4)
        fall=lambda p:np.stack([np.sign(p[:,0]+.012),-.25+0*p[:,0],np.where(p[:,2]>.02,.35,-.6)],1)
        grow(360,lambda p:p[:,1]>y0+.05,fall,.085,.015,.013,seg=6,sag=.8);grow(60,lambda p:(p[:,2]>.05)&(p[:,1]>y0+.05),lambda p:np.stack([np.sign(p[:,0]+.012)*.9,-.3+0*p[:,0],.7+0*p[:,0]],1),.075,.010,.012,seg=6,sag=1.5)
    if name=='gunner':grow(230,lambda p:p[:,1]<y0+.055,down,.024,.011,.003,seg=3)
    if name=='engineer':grow(260,lambda p:p[:,1]<y0+.055,down,.040,.013,.006,seg=3,sag=.5)
    # the beard: short cards on the jaw, over the painted stubble
    sv,sn=skin['v'],skin['n'];x,y,z=sv.T;ax=abs(x);m=(y<mo+.026-.25*np.maximum(.03-ax,0)+.9*np.maximum(ax-.045,0))&(y>mo-.060)&(z>e_[2]-.085)&(ax<.075)&~((ax<.027)&(abs(y-mo)<.0075));m&=(hypo(ax-.03,y-mo-.045)>.020)
    def face(m,nb,flow,L,w,lift,**k):
        i=np.where(m)[0];i=i[rng.integers(len(i),size=nb)];cards(sv[i].astype(float)-sn[i]*.001,sn[i].astype(float),flow(x[i])+rng.normal(size=(nb,3))*.25,L[0]+L[1]*rng.random(nb),w*(1+.5*rng.random(nb)),lift[0]+lift[1]*rng.random(nb),c0-[0,.05,0],dict(v=sv,n=sn),**k)
    chin=lambda q:np.stack([.25*np.sign(q),-1+0*q,.25+0*q],1);lip=(y>mo+.0075)&(y<mo+.021-.20*ax)&(ax<.033)&(z>e_[2]-.03);side=lambda q:np.stack([np.sign(q)*1.,-.55+0*q,.15+0*q],1)
    if name=='rifleman':face(m,1150,chin,(.010,.005),.006,(.0030,.002),seg=2,cols=(4,8))
    if name=='gunner':face(m,800,chin,(.0055,.003),.005,(.0015,.001),seg=1,cols=(4,8))
    if name=='scout':
        face(lip,120,side,(.012,.007),.0045,(.0035,.002),seg=3,cols=(4,8),sag=.7);face((ax<.017)&(y<mo-.013)&(y>mo-.050)&(z>e_[2]-.03),170,chin,(.014,.008),.005,(.0035,.002),seg=2,cols=(4,8))
    if name=='engineer':
        face(m,700,chin,(.020,.010),.008,(.006,.004),seg=3,cols=(4,8));face(m&(y<mo-.012),620,chin,(.050,.028),.011,(.010,.007),seg=4,cols=(0,8),sag=.5);face(lip,260,side,(.022,.010),.007,(.006,.003),seg=3,cols=(4,8),sag=.9)
    for p in ps:
        if p['name'].startswith('Hair'):p['base']=np.array(M['hair']);p['tex']=None;p['c']=None
    return ps+out

def noise(p,s,seed):
    from scipy.ndimage import map_coordinates
    return map_coordinates(np.random.default_rng(seed).random((48,)*3),((p/s)%48).T,order=1,mode='grid-wrap')
def rough(p,s,seed):return (noise(p,s,seed)*4+noise(p,s/2.1,seed+1)*2+noise(p,s/4.3,seed+2)+noise(p,s/9,seed+3)*.7)/7.7
def smooth(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def height(name,p,k):
    """the small shapes no triangle shows: weave, knitting, cracked leather. In meters"""
    x,y,z=p.T;h=np.zeros(len(p));a=np.arctan2(x,z)
    def on(c,f):
        m=k==c
        if m.any():h[m]=f(p[m],x[m],y[m],z[m],a[m])
    on('coat',lambda p,x,y,z,a:.0011*rough(p,.006,1)+.0035*np.abs(noise(p*[1,.6,1],.035,2)-.5)+.0016*np.abs(noise(p,.014,3)-.5))
    on('legs',lambda p,x,y,z,a:.0008*rough(p,.005,4)+.0030*np.abs(noise(p*[1,1.5,1],.03,5)-.5))
    on('top',lambda p,x,y,z,a:.0006*rough(p,.005,6)+.0024*np.abs(noise(p,.026,7)-.5))
    on('scarf',lambda p,x,y,z,a:.0016*np.abs(np.sin(y*330+1.5*np.sin(x*700+z*700)))+.0008*rough(p,.004,8))
    on('apron',lambda p,x,y,z,a:.0010*rough(p,.005,13)+.0036*np.abs(noise(p*[1,.7,1],.030,14)-.5))
    on('hat',lambda p,x,y,z,a:.0008*rough(p,.005,15)+.0022*np.abs(noise(p,.022,16)-.5))
    on('wrap',lambda p,x,y,z,a:.0008*rough(p,.004,17)+.0016*np.abs(noise(p*[2,1,1],.012,18)-.5))
    for c in('shoe','strap','pad'):on(c,lambda p,x,y,z,a:.0026*np.abs(noise(p,.016,9)-.5)+.0012*np.abs(noise(p,.006,10)-.5))
    def lines(p,x,y,z,a):
        ex,ey,ez,mo=FACE['x'],FACE['y'],FACE['z'],FACE['m'];ax=abs(x);f=(z>ez-.055)&(ax<.08)&(y>mo-.03);u=y-ey
        q=.0009*np.exp(-((((u-.040)/.0105+.5*noise(p,.03,51))%1-.5)/.10)**2)*(u>.030)*(u<.078)*smooth(.05,.03,ax)
        q=q+.0006*np.exp(-(((u+.002)/(np.maximum(ax-.045,1e-4)*.9+.0012)*1.1%1-.5)/.16)**2)*(ax>.050)*(ax<.066)*(abs(u)<.016)
        q=q+.0006*np.exp(-((u+.0165+.25*(ax-ex)**2/.02)/.0022)**2)*(abs(ax-ex)<.015)
        return .0005*rough(p,.0045,11)-q*f
    on('skin',lines)
    on('metal',lambda p,x,y,z,a:.0005*rough(p,.004,12))
    return h
def relief(name,p,k,n,W):
    e=.0012;h=height(name,p,k);g=np.stack([(height(name,p+np.eye(3)[i]*e,k)-h)/e for i in range(3)],1);g=np.clip(g,-.8,.8);n=n-(g-n*(g*n).sum(1,keepdims=True));return n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-9)
def paint(name,p,k,c,W):
    c=c.copy();x,y,z=p.T;ax=abs(x);neck,hip,knee,ank,hx=W['Neck'][1],W['Hips'][1],W['LeftLeg'][1],W['LeftFoot'][1],W['LeftHand'][0];ex,ey,ez,mo=FACE['x'],FACE['y'],FACE['z'],FACE['m'];g=lambda u,v,a,b:np.exp(-(u/a)**2-(v/b)**2)
    def mix(m,col,a=1.):
        m=np.clip(m*a,0,1)[:,None];c[:]=c*(1-m)+np.array(col)*m
    is_=lambda *q:np.isin(k,q).astype(float)
    sk=is_('skin')*(c.sum(1)>.04);hd=sk*(y>neck+.01)*(ax<.13);fr=hd*smooth(ez-.06,ez-.025,z);big=rough(p,.09,31);mid=rough(p,.035,32);fine=rough(p,.011,33);cloth=is_('coat','legs','top','scarf','strap','shoe')
    M=MEN[name];hc=np.array(M['hair'])
    if True:
        # a pale man who has slept badly for a month: red nose and lids, blue under the eyes, three weeks of beard, soot
        c[:]=c*(1-.36*sk[:,None])+(c@[.3,.59,.11])[:,None]*.36*sk[:,None];c[:]=c*(1+sk[:,None]*(np.array([[.80,.86,.92]])-1))
        mix(fr*g(x,y-(ey-.045),.02,.014)+.6*fr*g(ax-.045,y-(ey-.045),.02,.014),[.24,.095,.07],.22)
        mix(fr*g(ax-ex+.002,y-ey+.012,.020,.010),[.085,.045,.045],.62);mix(fr*g(ax-ex+.004,y-ey-.010,.022,.009),[.10,.052,.040],.60);mix(fr*g(ax-.050,y-(mo+.030),.014,.022),[.12,.065,.05],.35)
        jaw=smooth(mo+.030,mo+.006,y-.55*np.maximum(ax-.030,0))*smooth(neck+.022,neck+.05,y)+g(x,y-mo-.0165,.026,.006)
        side=smooth(.052,.064,ax)*smooth(ey-.005,ey-.03,y)*smooth(ez-.085,ez-.055,z);lip=g(x,y-mo,.025,.0065)
        beard=np.clip(np.maximum(jaw,side)*(1-lip)*smooth(ez-.10,ez-.06,z)*hd,0,1);beard*=.85+.3*(noise(p,.02,43)-.5);hair_=noise(p*[1,.5,1],.0017,41)
        if name=='scout':beard=fr*hd*np.maximum(smooth(.018,.013,ax)*smooth(mo-.012,mo-.016,y)*smooth(mo-.052,mo-.046,y),smooth(mo+.006,mo+.009,y)*smooth(mo+.022,mo+.017,y+.20*ax)*smooth(.036,.030,ax))
        if name=='gunner':beard=beard*.75
        mix(beard,hc*1.3,.80);mix(beard*smooth(.35,.75,hair_),hc*.5,.60)
        bt_=ax-.016;by=ey+.0155+.24*np.minimum(bt_,.022)-.40*np.maximum(bt_-.022,0);brow=fr*smooth(-.002,.006,bt_)*smooth(.040,.026,bt_)*smooth(1.35,.4,abs(y-by)/(.0034*(1-.55*smooth(.014,.038,bt_))))*smooth(.15,.5,noise(p*[1,1,1],.0024,45));mix(brow*(.7+.3*hair_),hc*.65,.85);mix(fr*(.5+mid)*smooth(.47,.6,rough(p,.045,47)),[.055,.036,.025],.55)
        mix(sk*smooth(.56,.72,mid)*np.where(hd>0,.35,.9),[.045,.03,.02],.75);mix(hd*smooth(.60,.68,rough(p*[1,.5,1],.05,35)),[.03,.022,.017],.5)
        mix(sk*smooth(hx+.01,hx+.10,ax)*(.4+.6*mid),[.05,.032,.022],.65)
        if name=='rifleman':
            # flannel: red and black squares with a pale line
            t=k=='top';u,v=x,y;sq=lambda q,w:smooth(.46,.54,abs((q/w)%1-.5)*2);a_,b_=sq(np.where(ax>.2,y*1.0,x),.05),sq(np.where(ax>.2,x,y),.05);pl=.30+.9*(a_*.5+b_*.5);line=np.maximum(abs(((np.where(ax>.2,y,x)/.05+.25)%1)-.5)<.035,abs(((np.where(ax>.2,x,y)/.05+.25)%1)-.5)<.035)
            q=np.array([.085,.016,.014])*pl[:,None]+np.array([.07,.055,.035])*line[:,None]*.6;c[t]=(q*(.5+.9*(c[:,:1]/.2)))[t]
            # trousers: thin stripe, a patch on the left knee with big stitches
            l=is_('legs');mix(l*(abs((x/.011)%1-.5)<.12),[.16,.145,.12],.25);px,py_=x-.105,y-knee-.01;pa=l*(z>0)*(abs(px)<.055)*(abs(py_)<.065);mix(pa,[.06,.075,.085],.85);ed=np.maximum(abs(px)/.055,abs(py_)/.065);mix(l*(z>0)*(ed<1.06)*(ed>.93)*(abs((np.where(abs(px)/.055>abs(py_)/.065,py_,px)/.012)%1-.5)<.25),[.30,.25,.16],.8)
            c_=is_('coat');c[:]=c*(1+c_[:,None]*(np.array([[.60,.56,.56]])-1));c[:]=c*(1+c_*(.9*(big-.5)+.7*(fine-.5)))[:,None];mix(c_*smooth(.53,.66,rough(p*[1,.5,1],.06,36)),[.035,.027,.016],.75);mix(c_*smooth(.60,.68,rough(p,.025,37)),[.15,.13,.085],.35)
            s_=is_('scarf');c[:]=c*(1-.60*s_[:,None])+.004*s_[:,None];c[:]=c*(1+s_*(1.2*(fine-.5)+.15*np.sin(y*330)))[:,None];mix(s_*smooth(.58,.70,mid),[.05,.022,.016],.6)
        for q in('strap','shoe'):m=is_(q);mix(m*smooth(.56,.72,fine),[.16,.10,.06],.5);mix(m*smooth(.50,.66,mid),[.022,.016,.011],.6)
        mix(is_('metal','button')*smooth(.45,.7,rough(p,.012,38)),[.07,.045,.028],.55)
    def worn(q,col,var=1.,dirt=.6):
        m=is_(q);c[:]=c*(1-m[:,None])+m[:,None]*np.array(col)*(1+var*(.8*(big-.5)+.8*(fine-.5)+.6*(mid-.5)))[:,None];mix(m*smooth(.53,.66,rough(p*[1,.5,1],.06,36)),[.022,.016,.010],dirt)
    if name=='scout':
        c[:]=c*(1-sk[:,None])+sk[:,None]*c*np.array([[.56,.47,.42]])
        # greasepaint, put on weeks ago: cracked, rubbed off at the edges, black around the eyes and run down the cheeks
        wp=hd*smooth(ez-.075,ez-.045,z)*smooth(mo-.066,mo-.045,y+.006*(mid-.5))*smooth(ey+.082,ey+.060,y+.03*(mid-.5))*(1-.85*smooth(.47,.60,rough(p*[1,.7,1],.030,71)))*(1-.6*smooth(.52,.62,fine));mix(wp*(1-.55*beard),[.37,.36,.33],.88);mix(wp*smooth(.50,.66,rough(p*[1,.5,1],.045,72)),[.09,.075,.06],.55)
        r_=np.hypot((ax-ex)/.0235,(y-ey-.001)/.0190);bl=fr*smooth(1.12,.80,r_+.30*(mid-.5));run=fr*np.exp(-((ax-ex+.002*np.sin(y*300))/.0042)**2)*smooth(ey-.062,ey-.030,y)*smooth(ey,ey-.012,y);run=np.maximum(run,.8*fr*np.exp(-((ax-ex-.009)/.0026)**2)*smooth(ey-.045,ey-.02,y)*smooth(ey,ey-.012,y));up_=fr*np.exp(-((ax-ex)/.0040)**2)*smooth(ey+.050,ey+.028,y)*smooth(ey+.006,ey+.014,y)
        mix(np.maximum(bl,np.maximum(run,up_*.8)),[.010,.009,.009],.90);mix(fr*g(x,y-mo,.026,.0045),[.05,.014,.013],.8);mix(brow,[.008,.007,.007],.8)
        # ink on the arms
        arm=sk*smooth(hx-.27,hx-.25,ax)*smooth(hx+.015,hx-.005,ax);th=np.arctan2(y-neck+.05,z+.03);ink=np.maximum(smooth(.80,.92,np.sin(ax*120+3*np.sin(th*2)+6*noise(p,.03,81))),np.maximum(smooth(.10,.05,abs(noise(p,.019,82)-.5)*2),((abs(ax-hx+.05)<.004)|(abs(ax-hx+.064)<.002))*1.));mix(arm*ink,[.014,.020,.024],.80);mix(sk*(y<1.)*(.4+.6*mid),[.05,.035,.025],.7)
        worn('top',[.26,.235,.18],1.1,.5)
        for q,w_,a_,b2 in(('coat',.026,[.062,.012,.011],[.014,.011,.011]),('legs',.022,[.028,.024,.023],[.060,.017,.015])):
            worn(q,[1.,1.,1.],.6,0);m=is_(q);st=smooth(.10,.16,abs((x/w_+.25)%1-.5));c[:]=c*(1-m[:,None])+m[:,None]*c*((np.array(a_)*st[:,None]+np.array(b2)*(1-st[:,None])));mix(m*smooth(.54,.67,rough(p,.07,36)),[.022,.016,.010],.65)
        mix(is_('coat')*(z>0)*(abs(x+.009)<.0016)*(y<neck-.2),[.006,.004,.004],.9)
        l=is_('legs')*(z>0);hl=l*smooth(1.1,.75,np.hypot((x-.11)/.040,(y-knee-.11)/.050)+1.6*(mid-.5));mix(hl,[.105,.060,.045],.9);mix(l*smooth(1.35,1.05,np.hypot((x-.11)/.040,(y-knee-.11)/.050)+1.6*(mid-.5))*(1-hl),[.10,.075,.06],.5)
        worn('scarf',[.095,.013,.012],1.2,.6)
        b_=is_('metal');c[:]=c*(1-.72*b_[:,None]);c[:]=c*(1+b_*(.9*(fine-.5)+.4*(mid-.5)))[:,None];mix(b_*smooth(.60,.72,mid),[.055,.018,.012],.6)
    if name in('gunner','engineer'):
        b_=is_('metal');c[:]=c*(1-.58*b_[:,None])*(1+b_*(1.1*(fine-.5)+.6*(mid-.5)))[:,None];mix(b_*smooth(.52,.66,mid),[.045,.022,.012],.6)
        worn('apron',[.060,.038,.022],1.2,.6);mix(is_('apron')*smooth(.57,.68,rough(p,.045,73)),[.15,.095,.055],.45);mix(is_('apron')*smooth(.60,.66,rough(p*[1,.3,1],.05,74)),[.012,.008,.006],.7)
        gl=is_('glow');gy=p[k=='glow'].mean(0) if (k=='glow').any() else p[0];hot=np.exp(-(((y-gy[1])/(.016 if name=='gunner' else .011))**2+((x-gy[0])/(.05 if name=='gunner' else .011))**2));c[:]=c*(1-gl[:,None])+gl[:,None]*(np.array([[.42,.19,.045]])+np.array([[.55,.50,.28]])*hot[:,None])
    if name=='gunner':
        worn('coat',[.040,.030,.021],1.2,.5);mix(is_('coat')*smooth(.58,.70,rough(p,.022,37)),[.12,.095,.06],.45);worn('top',[.035,.033,.032]);worn('legs',[.042,.034,.026])
        worn('hat',[.042,.030,.020],1.2,.5);mix(is_('hat')*smooth(.60,.70,fine),[.13,.10,.065],.5);worn('wrap',[.25,.215,.155],1.1,.55);mix(is_('wrap')*smooth(.60,.70,mid),[.07,.022,.014],.6);mix(is_('wrap')*smooth(.35,.10,abs((ax/.019)%1-.5)*2)*.8,[.05,.038,.026],.6)
    if name=='engineer':
        worn('top',[.028,.034,.045],1.2,.5);worn('legs',[.050,.040,.030]);worn('pad',[.070,.042,.023],1.2,.5);mix(is_('pad')*smooth(.58,.68,fine),[.17,.11,.065],.45)
        worn('hat',[.085,.066,.042],1.1,.5);mix(is_('hat')*smooth(.56,.68,rough(p,.03,75)),[.085,.045,.025],.45);mix(is_('hat')*smooth(.62,.70,fine),[.15,.13,.10],.35)
        worn('rope',[.115,.080,.045],1.2,.45);tw=(x*.5+y*.866)*.72+abs(z)*.5+(x*.866-y*.5)*.9;mix(is_('rope')*smooth(.30,.48,abs((tw/.0115)%1-.5)),[.018,.012,.007],.75);mix(is_('rope')*smooth(.20,.05,abs((tw/.0115)%1-.5)),[.20,.15,.09],.35)
        gv=sk*smooth(hx-.03,hx-.02,ax);c[:]=c*(1-gv[:,None])+gv[:,None]*np.array([[.055,.033,.019]])*(1+1.6*(fine-.5)+1.0*(mid-.5))[:,None];mix(gv*smooth(.57,.68,fine),[.15,.095,.055],.5)
        # coal in every line of the face
        mix(hd*smooth(.46,.62,rough(p,.030,76)),[.020,.017,.015],.55)
    e_=k=='eye';r_=np.hypot(ax-ex,y-ey+.0006);ir=smooth(.0062,.0056,r_);col=np.array([[.27,.235,.205]])*(1-ir[:,None])+ir[:,None]*(np.array([M['iris']])*(.55+.9*noise(p,.0012,61)[:,None])*(1-.75*smooth(.0045,.0060,r_))[:,None]);col=col*(1-smooth(.0026,.0021,r_))[:,None]+.002;c[e_]=(col*(.30+.70*smooth(ey+.0058,ey+.0005,y))[:,None])[e_]
    # mud from the ground up, dust in patches, worn edges
    w=cloth+is_('sole','apron','pad');mix(w*smooth(.50,.66,big)*.5,[.06,.045,.028],.75);m=w*(1-smooth(.02,.58,y+(big-.5)*.7));mix(m*(.45+.55*smooth(.35,.6,mid)),[.050,.034,.020],.85)
    return c

def strands(name,S=512):
    """the picture on the cards: 4 columns of long strands, 4 of short and sparse ones. RGBA"""
    from scipy.ndimage import gaussian_filter
    dark,light={'rifleman':([.019,.012,.008],[.085,.052,.031]),'scout':([.008,.007,.006],[.060,.050,.044]),'gunner':([.035,.033,.030],[.20,.19,.17]),'engineer':([.045,.041,.036],[.27,.255,.225])}[name];r=np.random.default_rng(3);c=np.zeros((S,S,4));c[:,:,:3]=dark;W_=S//8;yy=np.arange(S)
    for col in range(8):
        short=col>3
        for i in range(26 if short else 44):
            x0=W_*(.12+.76*r.random());bend=(r.random()-.5)*W_*.5;a0=r.random()*(.35 if short else .12);a1=.55+.45*r.random();t=yy/S;x=x0+bend*t**2+2.5*np.sin(t*7+i)*t;w=(1.5 if short else 1.9)*np.sqrt(np.clip(1.02-t/a1,0,1))+.15;q=r.random()**1.6;k=np.array(dark)*(1-q)+np.array(light)*q;X=np.arange(W_)[None]
            a=np.clip(w[:,None]-abs(X-x[:,None]),0,1)*((t>=(a0 if short else 0))&(t<a1))[:,None];z=c[:,col*W_:(col+1)*W_];z[:,:,:3]=z[:,:,:3]*(1-a[:,:,None])+k*(.75+.45*t[:,None,None])*a[:,:,None];z[:,:,3]=np.maximum(z[:,:,3],a)
    return c
