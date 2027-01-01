"""What tools/zombies.py puts on a body to make somebody else of it: a clown, a gas mask soldier.
dress() adds shapes to the full model, paint() colors the sheet before the dirt goes on. Meters, the face looks along +z"""
import numpy as np

def smooth(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def normals(v,f):
    n=np.zeros_like(v);q=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]])
    for c in range(3):np.add.at(n,f[:,c],q)
    return n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-12)
def grid(P,wrap):
    """rows of points to a skin of triangles"""
    a,b=P.shape[:2];v=P.reshape(-1,3);f=[]
    for i in range(a-1):
        for j in range(b if wrap else b-1):
            p,q=i*b+j,i*b+(j+1)%b;f+=[[p,q,p+b],[q,q+b,p+b]]
    return v,np.array(f)
def turn(v,yaw,pitch=0):
    c,s=np.cos(yaw),np.sin(yaw);v=v@np.array([[c,0,-s],[0,1,0],[s,0,c]]);c,s=np.cos(pitch),np.sin(pitch);return v
def ball(r,n=20):
    u=np.linspace(0,np.pi,n);w=np.linspace(0,2*np.pi,n*2,endpoint=False);P=np.stack([np.sin(u)[:,None]*np.cos(w),np.cos(u)[:,None]*np.ones_like(w),-np.sin(u)[:,None]*np.sin(w)],-1)*r;return grid(P,True)
def lathe(prof,n=40):
    """(radius, along z) pairs turned around z, looking outward"""
    w=np.linspace(0,2*np.pi,n,endpoint=False);return grid(np.array([[[r*np.cos(a),r*np.sin(a),z] for a in w] for r,z in prof]),True)
def tube(path,rad,n=18):
    T=np.gradient(path,axis=0);T/=np.linalg.norm(T,axis=1,keepdims=True);x=np.cross(T,[0,0,1.]);x/=np.linalg.norm(x,axis=1,keepdims=True)+1e-9;y=np.cross(T,x);w=np.linspace(0,2*np.pi,n,endpoint=False)
    return grid(path[:,None]+rad[:,None,None]*(np.cos(w)[None,:,None]*x[:,None]+np.sin(w)[None,:,None]*y[:,None]),True)

NEW=('sister','butcher','undertaker','sack')
FACE={}
players=None

def dress(name,ps,J,W):
    out=[]
    def add(mat,vf,on,color,out_from=None):
        v,f=vf
        if out_from is not None:            # the outside is away from this point
            n=normals(v,f)
            if ((v-out_from)*n).sum()<0:f=f[:,::-1]
        n=normals(v,f);w=np.zeros((len(v),4));j=np.zeros((len(v),4),int)
        for k,(b,q) in enumerate(on.items() if isinstance(on,dict) else [(on,1.)]):j[:,k]=J.index(b);w[:,k]=q
        out.append(dict(name=mat,v=v.astype(float),n=n,j=j,w=w/w.sum(1,keepdims=True),f=f.astype(np.int64),uv=None,c=None,base=np.array(color,float),rough=.8,tex=None,nt=None))
    skin=[p for p in ps if p['name'].startswith('Skin')][0];neck=W['Neck'][1];V=skin['v']
    front=lambda x,y:V[(abs(V[:,0]-x)<.012)&(abs(V[:,1]-y)<.012)][:,2].max()
    rng=np.random.default_rng(5)
    def hood(thick,bottom,fold,color,rounds=60):
        f=skin['f'];hd=V[:,1]>bottom;f=f[hd[f].all(1)];_,a,i=np.unique(np.round(V*2e5).astype(np.int64),axis=0,return_index=True,return_inverse=True);f=i.ravel()[f];v=V[a].copy()
        used=np.unique(f);m=-np.ones(len(v),int);m[used]=np.arange(len(used));src=a[used];v=v[used];f=m[f];f=f[(f[:,0]!=f[:,1])&(f[:,1]!=f[:,2])&(f[:,0]!=f[:,2])]
        from scipy.sparse import coo_matrix
        e=np.vstack([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]);A=coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),(len(v),)*2).tocsr();A.data[:]=1;d=np.asarray(A.sum(1)).ravel()
        for _ in range(rounds):v=v*.4+(A@v)/d[:,None]*.6
        v=v+normals(v,f)*thick
        q=skin['f'];skin['f']=q[~(V[:,1]>neck+.05)[q].all(1)]   # no nose or ears through it
        v=v+normals(v,f)*fold(v)[:,None]
        out.append(dict(name='Hood',v=v,n=normals(v,f),j=skin['j'][src],w=skin['w'][src],f=f,uv=None,c=None,base=np.array(color),rough=.8,tex=None,nt=None));return v
    def drape(mat,top,low,arc,color,off=.012,flare=.05,folds=(9,.01),rag=.06,over=('Apron','Gown')):
        """cloth that hangs around the body, arc: from and to, in radians, 0 is the front"""
        import open3d as o3d
        from scipy.ndimage import gaussian_filter,minimum_filter,maximum_filter
        from scipy.spatial import cKDTree
        sc=o3d.t.geometry.RaycastingScene();body=ps+[o for o in out if o['name'].startswith(over)]
        for p in body:sc.add_triangles(o3d.core.Tensor(p['v'].astype(np.float32)),o3d.core.Tensor(p['f'].astype(np.uint32)))
        n,m=70,170;a=np.linspace(*arc,m);rag_=rag*(.6*np.abs(np.sin(a*5.3+1))*np.abs(np.sin(a*2.1))+.4*rng.random(m));t=np.linspace(0,1,n)[:,None];Y=top-(top-low-rag_)*t
        dx,dz=np.sin(a)*np.ones_like(Y),np.cos(a)*np.ones_like(Y);o=np.stack([dx*.45,Y,dz*.45-.01],-1);ray=np.concatenate([o,np.stack([-dx,0*Y,-dz],-1)],-1)
        h=sc.cast_rays(o3d.core.Tensor(ray.astype(np.float32)))['t_hit'].numpy();R=np.where(np.isfinite(h),.45-h,0)
        R=maximum_filter(R,(5,7));hip=W['Hips'][1]-.02;k=int((Y[:,m//2]>hip).sum());k=min(max(k,1),n-1);R[k:]=np.maximum.accumulate(R[k-1:],0)[1:]
        full=abs(arc[1]-arc[0])>6.2;R=gaussian_filter(R,(3,5),mode=('nearest','wrap' if full else 'nearest'));dn=np.clip((hip-Y)/.6,0,1)
        R=R+off+flare*dn+folds[1]*(.25+dn*1.5)*(np.sin(a*folds[0])+.5*np.sin(a*folds[0]*2.3+Y*6))
        v,f=grid(np.stack([dx*R,Y,dz*R-.01],-1),False);nn=normals(v,f)
        if ((v*[1,0,1])*nn).sum()<0:f=f[:,::-1];nn=-nn
        bv=np.vstack([p['v'] for p in ps]);bj=np.vstack([p['j'] for p in ps]);bw=np.vstack([p['w'] for p in ps]);ok=abs(bv[:,0])<.24;bv,bj,bw=bv[ok],bj[ok],bw[ok];_,i=cKDTree(bv).query(v)
        WW=np.zeros((len(v),len(J)));np.add.at(WW,(np.arange(len(v))[:,None],bj[i]),bw[i])
        h=smooth(0,.45,hip-v[:,1]);l=smooth(-.10,.10,v[:,0]);S=np.zeros_like(WW);S[:,J.index('Hips')]=1-h*.85;S[:,J.index('LeftUpLeg')]=h*.85*l;S[:,J.index('RightUpLeg')]=h*.85*(1-l)
        b=smooth(hip+.12,hip,v[:,1])[:,None];WW=WW*(1-b)+S*b;jj=np.argsort(-WW,1)[:,:4];ww=np.take_along_axis(WW,jj,1)
        out.append(dict(name=mat,v=v,n=nn,j=jj,w=ww/ww.sum(1,keepdims=True),f=f,uv=None,c=None,base=np.array(color,float),rough=.8,tex=None,nt=None))
    def up(prof,at,tilt=0,n=44,squash=1.):
        """turned around an upright line: hats"""
        q,f=lathe(prof,n);v=np.stack([q[:,0]*squash,q[:,2],q[:,1]],1);c,s_=np.cos(tilt),np.sin(tilt);v=v@np.array([[1,0,0],[0,c,-s_],[0,s_,c]]).T;return v+at,f
    if players and name in players.NAMES:return players.dress(name,ps,out,J,W,dict(globals(),**locals()))
    if name in NEW:
        ev=np.vstack([p['v'] for p in ps if p['name'].startswith('Eye')]);tv=np.vstack([p['v'] for p in ps if p['name'].startswith('Teeth')]);R_=ev[ev[:,0]>0].mean(0);FACE.update(x=R_[0],y=R_[1],z=R_[2],m=tv[:,1].mean(),skull=V[:,1].max())
        hd=V[(V[:,1]>R_[1]+.03)];hc=(hd.max(0)+hd.min(0))/2;hr=(hd.max(0)-hd.min(0))/2;print('face',FACE,'head',hc,hr)
    if name=='sister':
        ps=[p for p in ps if not p['name'].startswith('Hair')]
        drape('Gown',W['Spine1'][1],.24,(-np.pi,np.pi),[.10,.115,.125],folds=(13,.011),flare=.07)
        drape('Apron',W['Spine2'][1]+.06,.33,(-.95,.95),[.55,.52,.45],off=.009,flare=.015,folds=(8,.005),rag=.10)
        # the veil: tight over the skull, open at the face, loose on the shoulders
        t=np.linspace(0,1,60)[:,None];a=np.linspace(.62,2*np.pi-.62,150);a=np.pi+(a-np.pi)*(1+(np.pi/(np.pi-.62)-1)*(1-smooth(.12,.42,t)))
        top=FACE['skull']+.012;Y=top-t*(top-(neck+.0))-.0;ell=np.sqrt(np.clip(1-((1-np.clip(t/.42,0,1))**2),0,1));flow=smooth(.5,1,t)
        rx=(hr[0]+.016)*ell+.055*flow;rz=(hr[2]+.018)*ell+.03*flow;fd=.007*np.sin(a*12)*flow
        P=np.stack([(rx+fd)*np.sin(a),Y*np.ones_like(a),hc[2]+(rz+fd)*np.cos(a)],-1);v,f=grid(P,False);c=np.array([0,hc[1],hc[2]]);add('Hatveil',(v,f),{'Head':.999,'Spine2':.001},[.56,.53,.46],c)
        q=out[-1];k=smooth(neck+.10,neck,q['v'][:,1]);q['w'][:,0]=1-k*.7;q['w'][:,1]=k*.7
        # the band across the forehead
        g=up([(1.02,-.5),(1.05,-.45),(1.06,0),(1.05,.45),(1.02,.5)],[0,0,0]);vv=g[0]*[hr[0]+.006,.042,hr[2]+.008]+[0,R_[1]+.055,hc[2]];add('Hatband',(vv,g[1]),'Head',[.56,.53,.46],np.array([0,R_[1]+.055,hc[2]]))
    if name=='butcher':
        drape('Apron',W['Spine2'][1]+.02,.36,(-1.25,1.25),[.085,.045,.024],off=.012,flare=.02,folds=(5,.004),rag=.05)
    if name=='undertaker':
        drape('Coat',W['Hips'][1]+.10,.30,(.16,2*np.pi-.16),[.03,.03,.034],off=.010,flare=.07,folds=(11,.012),rag=.12)
        b_=R_[1]+.062;r=max(hr[0],hr[2])+.006
        add('Hat',up([(r,-.004),(r+.072,-.012),(r+.078,-.008),(r+.072,-.002),(r+.005,.008),(r-.002,.02),(r-.006,.075),(r+.004,.125),(r+.002,.131),(r*.6,.124),(.0005,.12)],[0,b_,hc[2]],.10,squash=hr[0]/hr[2]*1.06),'Head',[.022,.021,.024],np.array([0,b_+.04,hc[2]]))
        add('Hatband',up([(r-.001,.008),(r+.004,.010),(r+.001,.036),(r-.004,.038)],[0,b_,hc[2]],.10,squash=hr[0]/hr[2]*1.06),'Head',[.13,.02,.016],np.array([0,b_+.02,hc[2]]))
    if name=='sack':
        ps=[p for p in ps if not p['name'].startswith(('Hair','Helmet','Eye','Teeth','Gum','Strap'))]
        v=hood(.022,neck-.03,lambda v:.0035*np.sin(v[:,0]*75+5*np.sin(v[:,1]*22))*np.sin(v[:,1]*48+3*np.sin(v[:,0]*30))+.005*np.sin(np.arctan2(v[:,0],v[:,2])*11)*smooth(neck+.12,neck+.04,v[:,1])+.012*smooth(neck+.03,neck-.02,v[:,1]),[.30,.215,.115],90)
        # two corners where the sack is sewn shut
        o=out[-1];vv=o['v'];T=FACE['skull'];g=np.exp(-((abs(vv[:,0])-.075)/.03)**2-((vv[:,1]-T+.035)/.035)**2-((vv[:,2]-hc[2])/.05)**2);vv+=np.stack([np.sign(vv[:,0])*.03*g,.038*g,0*g],1);o['n']=normals(vv,o['f'])
        hz=lambda x,y:vv[(abs(vv[:,0]-x)<.014)&(abs(vv[:,1]-y)<.014)][:,2].max()
        for s in(-1,1):
            x,y=s*.036,R_[1];g=ball(.0125,12);add('Eyehole',(g[0]*[1.1,.8+.25*(s>0),.5]+[x,y,hz(x,y)-.001],g[1]),'Head',[.8,.6,.2],np.array([x,y,hz(x,y)]))
        a=np.linspace(0,2*np.pi,90)
        for i in range(3):
            y=neck+.052-.013*i;rr=vv[(abs(vv[:,1]-y)<.012)&(abs(vv[:,0])<.085)];ex=abs(rr[:,0]).max()+.002;z0,z1=rr[:,2].min()-.002,rr[:,2].max()+.002;P=np.stack([ex*np.sin(a),y+.004*np.sin(a*2+i),(z0+z1)/2+(z1-z0)/2*np.cos(a)],1);g=tube(P,np.full(90,.0075),8);add('Hoserope',g,{'Head':.5,'Neck':.5},[.22,.155,.08])
            q=out[-1];c_=np.repeat(P,8,0)
            if ((q['v']-c_)*q['n']).sum()<0:q['f']=q['f'][:,::-1];q['n']=-q['n']
        drape('Apron',W['Spine2'][1]+.02,W['Hips'][1]-.32,(-.95,.95),[.055,.07,.085],off=.008,flare=.0,folds=(4,.003),rag=.05)
    if name=='clown':
        ps=[p for p in ps if not p['name'].startswith('Hair')]
        nose=V[(abs(V[:,0])<.012)&(V[:,1]>neck+.13)&(V[:,1]<neck+.2)];tip=nose[nose[:,2].argmax()]
        v,f=ball(.021);add('Nose',(v+tip+[0,.0,.006],f),'Head',[.42,.012,.01],tip)
        # a ruff of three limp layers
        for k in range(3):
            a=np.linspace(0,2*np.pi,240,endpoint=False);r=np.linspace(0,1,9);wave=np.sin(a*(13+k)+k)[None]*r[:,None]**.7
            R=.062+r[:,None]*(.125-.012*k)+.006*wave;y=neck+.035-.024*k-r[:,None]**1.6*.05+wave*.017
            P=np.stack([R*np.cos(a)*1.08,y*np.ones_like(R),R*np.sin(a)-.018],-1);v,f=grid(P,True);f=f if normals(v,f)[:,1].mean()>0 else f[:,::-1]
            add('Ruff',(v,f),{'Neck':.45,'Spine2':.55},[[.62,.57,.47],[.36,.03,.025],[.62,.57,.47]][k])
        # what is left of the wig: a clump over each ear
        for s in(-1,1):
            for i in range(7):
                v,f=ball(.03+.014*rng.random(),16);n=v/np.linalg.norm(v,axis=1,keepdims=True)
                v=v*(1+.16*np.sin(n[:,:1]*9+i)*np.sin(n[:,1:2]*8+2*i)+.10*np.sin(n[:,2:]*17+i)*np.sin(n[:,1:2]*19))
                c=np.array([s*(.088+.03*rng.random()),neck+.205+.075*(rng.random()-.35),-.035+.065*(rng.random()-.5)]);add('Wig',(v+c,f),'Head',[.40,.085,.012],c)
        top=[p for p in ps if p['name'].startswith('Orange')][0]['v']
        for y in(1.33,1.2,1.07):
            z=top[(abs(top[:,0])<.03)&(abs(top[:,1]-y)<.02)][:,2].max();v,f=ball(.027,16);v=v*(1+.1*np.sin(v[:,:1]*400)*np.sin(v[:,1:2]*400));add('Pom',(v+[0,y,z+.008],f),'Spine2' if y>1.25 else 'Spine1' if y>1.15 else 'Spine',[.5,.04,.03],np.array([0,y,z]))
    if name=='gasmask':
        ps=[p for p in ps if not p['name'].startswith(('Hair','Helmet','Eye','Teeth','Gum','Strap'))]
        # the hood: his own head, made smooth and a centimeter thicker
        v=hood(.013,neck-.02,lambda v:.0022*np.sin(v[:,1]*150+4*np.sin(v[:,0]*40))*smooth(neck+.14,neck+.05,v[:,1]),[.028,.027,.025])
        hz=lambda x,y:v[(abs(v[:,0]-x)<.014)&(abs(v[:,1]-y)<.014)][:,2].max()
        ey=neck+.208
        for s in(-1,1):
            x=s*.040;z=hz(x,ey)+.004;yaw=s*.42
            g=lathe([(.0385,-.016),(.0385,.004),(.036,.009),(.031,.010),(.028,.006),(.0275,-.004)]);add('Ring',(turn(g[0],-yaw)+[x,ey,z],g[1]),'Head',[.075,.066,.05])
            g=lathe([(.0285,.0005),(.02,.003),(.01,.004),(.0005,.0045)],20);vv=turn(g[0],-yaw)+[x,ey,z];ff=g[1] if (normals(vv,g[1])[:,2].mean()>0) else g[1][:,::-1];add('Eyeglass',(vv,ff),'Head',[.8,.5,.1])
        sy=neck+.115;sz=hz(0,sy)
        rot=lambda q:q@np.array([[1,0,0],[0,np.cos(.45),-np.sin(.45)],[0,np.sin(.45),np.cos(.45)]]).T
        g=lathe([(.042,-.03),(.041,.0),(.034,.014),(.033,.034),(.039,.036),(.039,.052),(.03,.055),(.0005,.055)]);snout=rot(g[0]*[1,1,1]);snout=snout*[1,-1,1] if rot(np.array([[0,0,1.]]))[0,1]>0 else snout
        vv=snout+[0,sy,sz];add('Snout',(vv,g[1]),'Head',[.035,.033,.028],np.array([0,sy,sz]))
        # the hose down to a canister on the chest
        vest=np.vstack([p['v'] for p in ps if p['name'].startswith(('Vest','Camo'))]);cy=neck-.27;cx=.055
        cz=vest[(abs(vest[:,0]-cx)<.03)&(abs(vest[:,1]-cy)<.05)][:,2].max()+.03
        a,b=np.array([0,sy-.035,sz+.045]),np.array([cx,cy+.085,cz]);t=np.linspace(0,1,260)[:,None];P=(1-t)**3*a+3*t*(1-t)**2*(a+[-.01,-.07,.05])+3*t*t*(1-t)*(b+[.02,.12,.07])+t**3*b
        v_,f_=tube(P,.0155+.0026*np.sin(t[:,0]*2*np.pi*34));tt=np.repeat(t[:,0],18);add('Hose',(v_,f_),{'Head':1-smooth(.1,.8,tt),'Spine2':smooth(.1,.8,tt)},[.045,.04,.034])
        n_=normals(v_,f_);c_=np.repeat(P,18,0)
        if ((v_-c_)*n_).sum()<0:out[-1]['f']=out[-1]['f'][:,::-1];out[-1]['n']=-n_
        g=lathe([(.0005,-.085),(.036,-.085),(.044,-.08),(.044,-.03),(.046,-.027),(.046,-.02),(.044,-.017),(.044,.06),(.036,.068),(.022,.07),(.02,.088),(.0005,.088)]);vv=np.stack([g[0][:,0],g[0][:,2],g[0][:,1]],1)+[cx,cy,cz];add('Canister',(vv,g[1]),'Spine2',[.11,.12,.075],np.array([cx,cy,cz]))
        # the rags of a long coat
        a=np.linspace(.16,2*np.pi-.16,150)+np.pi/2;r=np.linspace(0,1,40);hem=.10*np.abs(np.sin(a*7))*np.abs(np.sin(a*2.3+1))+.03*rng.random(150);top_,low=W['Hips'][1]+.07,.40
        R=.0+r[:,None];Y=top_-(top_-low-hem)*R;fold=np.sin(a*11)*.014*R;X=(.185+.055*R+fold)*np.cos(a);Z=(.145+.085*R+fold)*np.sin(a)-.01
        v_,f_=grid(np.stack([X,Y*np.ones_like(X),Z],-1),False);n_=normals(v_,f_)
        if ((v_*[1,0,1])*n_).sum()<0:f_=f_[:,::-1]
        h=smooth(0,.55,(top_-v_[:,1])/(top_-low));l=smooth(-.10,.10,v_[:,0]);add('Skirt_Coat',(v_,f_),{'Hips':1-h*.85,'LeftUpLeg':h*.85*l,'RightUpLeg':h*.85*(1-l)},[.07,.068,.055])
    return ps+out

def paint(name,p,k,c,W):
    """p: where on the body, k: what it belongs to, c: linear color"""
    if players and name in players.NAMES:return players.paint(name,p,k,c,W)
    c=c.copy();neck=W['Neck'][1];x,y,z=p.T;lum=(c@[.3,.59,.11])[:,None];noise=lambda f,o=0:.5+.25*np.sin(x*f+o+2*np.sin(y*f*.7))+.25*np.sin(y*f*1.3+o*2+2*np.sin(z*f*.9))
    def mix(m,col,a=1.):
        m=(m*a)[:,None];c[:]=c*(1-m)+np.array(col)*m
    if name=='clown':
        t=k=='top';red=np.clip((c[:,0]-c[:,1]*3.2)/(c[:,0]+1e-4),0,1)*(c[:,0]<.25);shade=np.clip(lum[:,0]/.24,.45,1.3)
        arm=abs(x)>.2;s=np.where(arm,(abs(x)/.052)%1,(x/.066+.25)%1)<.5;legs=y<W['Hips'][1]-.02
        left=x>0;col=np.where((s^left)[:,None],[[.36,.022,.018]],[[.60,.54,.42]]);col=np.where((legs&left)[:,None],np.where((((y/.085)%1-.5)**2+((x/.07)%1-.5)**2<.06)[:,None],[[.60,.5,.2]],[[.035,.06,.13]]),col)
        keep=red*.9;c[t]=(col*.72*shade[:,None]*(1-keep[:,None])+c*keep[:,None])[t]
        mix((k=='shoe').astype(float),[.30,.02,.015],.85)
        f=(k=='skin')&(y>neck+.02);face=f*smooth(.0,.045,z)*smooth(neck+.055,neck+.085,y);crack=smooth(.72,.9,noise(95))
        c[:]=c*(1-face[:,None]*.9)+np.array([.66,.64,.57])*(.55+.45*np.clip(lum/.2,.3,1.1))*face[:,None]*.9*(1-.55*crack[:,None])
        ey=neck+.202
        for q in(-1,1):
            d=abs(x-q*.034)/.019+abs(y-ey)/.052;mix(f*(z>.03)*smooth(1.12,.9,d),[.008,.007,.01],.95)
        # the smile, far too wide, and run out
        my=neck+.118+6.5*np.maximum(abs(x)-.012,0)**2*1.6;w=.0165*(1-smooth(.03,.075,abs(x)))+.0035
        mix(f*(z>.02)*(abs(x)<.078)*smooth(1.15,.85,abs(y-my)/w),[.26,.008,.006],.92)
        mix(f*(z>.03)*smooth(.6,.8,noise(210,1))*(y<neck+.12)*(abs(x)<.05)*smooth(neck+.03,neck+.1,y),[.16,.006,.005],.7)
        mix(f*(z<.03)*smooth(neck+.19,neck+.22,y),[.5,.47,.4],.45)
    if name=='gasmask':
        cl=np.isin(k,('top','legs','vest','belt'));blood=np.clip((c[:,0]-c[:,1]*2.2)/(c[:,0]+1e-4),0,1)*cl
        g=lum*np.array([[.50,.49,.41]])+.012;c[:]=np.where(cl[:,None],g*(1-blood[:,None])+c*blood[:,None]*.6,c)
        mix((k=='shoe')|(k=='sole'),[.02,.018,.015],.85)
        mix((k=='skin')*smooth(W['LeftHand'][0]-.10,W['LeftHand'][0]-.085,abs(x)),[.022,.02,.017],.95)
        h=k=='mask';mix(h*smooth(.45,.8,noise(38))*(c[:,1]<.07),[.11,.1,.075],.35)
    if name=='gasmask':c[k=='kit']*=.55
    if name in NEW:
        ex,ey,ez,my=FACE['x'],FACE['y'],FACE['z'],FACE['m'];sk=(k=='skin').astype(float);shade=np.clip(lum[:,0]/.3,.3,1.25);ax=abs(x);head=smooth(neck-.01,neck+.06,y)*(ax<.13)
        if name!='sack':
            # dead for weeks: ashen, black around the eyes, hollow cheeks, no nose left, the mouth torn open
            c[:]=np.where(k[:,None]=='skin',np.array([.56,.52,.45])*shade[:,None]*(.8+.35*noise(60)[:,None]),c)
            vein=smooth(.055,.0,abs(np.sin(x*55+2.2*np.sin(y*38)+1.5*np.sin(z*40))*np.sin(y*47+2*np.sin(x*41)+z*30)));mix(sk*vein,[.10,.06,.075],.5)
            f=sk*head*smooth(ez-.06,ez-.02,z)
            mix(f*smooth(1.25,.55,np.hypot((ax-ex)/.027,(y-ey)/.024)),[.012,.008,.008],.96)
            mix(f*smooth(1.2,.3,np.hypot((ax-.052)/.020,(y-(my+.022))/.034)),[.05,.03,.026],.75)
            mix(f*smooth(1.15,.8,np.hypot(x/.013,(y-(ey-.05))/.017)),[.03,.007,.006],.9)
            yy=my+5*np.maximum(ax-.01,0)**2;mix(f*(ax<.062)*smooth(1.5,.6,abs(y-yy)/(.019*(1-smooth(.015,.062,ax))+.002)+.25*noise(130)),[.045,.006,.005],.92)
            mix(sk*smooth(W['LeftHand'][0]-.06,W['LeftHand'][0]+.07,ax),[.035,.026,.022],.88)
        def gore(s):
            # spatter that ran down: blotches with long thin tails
            from scipy.ndimage import map_coordinates
            n=lambda u,v,o:map_coordinates(np.random.default_rng(o).random((40,)*3),(np.stack([x/u,y/v,z/u])+7)%40,order=1,mode='grid-wrap')
            a=n(.06,.09,s)*.5+n(.025,.035,s+10)*.3+n(.01,.014,s+20)*.2;d=n(.011,.22,s+30)*.7+n(.005,.3,s+40)*.3
            return np.maximum(smooth(.55,.62,a),.85*smooth(.58,.68,d)*smooth(.40,.55,a))
        if name=='sister':
            ap=(k=='apron')&(c[:,0]>.3);top=np.isin(k,('top',));c[:]=np.where(top[:,None],lum*np.array([[.42,.46,.5]]),c)
            mix(ap*gore(1)*smooth(.45,.75,y)*smooth(.17,.05,ax),[.10,.007,.005],.92)
            cr=lambda cx,cy,s:((abs(x-cx)<s*.33)&(abs(y-cy)<s))|((abs(y-cy)<s*.33)&(abs(x-cx)<s))
            mix(((k=='apron')&(z>0)&cr(0,W['Spine2'][1]-.05,.05)).astype(float),[.34,.012,.01],.95);mix(((k=='helmet')&(z>ez-.03)&cr(0,ey+.056,.02)).astype(float),[.34,.012,.01],.95)
            mix((k=='helmet')*gore(4),[.16,.02,.012],.5)
        if name=='butcher':
            mix((k=='apron')*gore(2)*smooth(.4,.7,y),[.055,.005,.004],.92);cl=np.isin(k,('top','legs'));c[:]=np.where(cl[:,None],lum*np.array([[.75,.68,.55]]),c);c[k=='legs']*=.7
            # a dirty bandage around the skull and over one eye
            d=(y-(ey+.035))-.35*x;w=(abs(d)<.036)&(k=='skin')&(y>ey-.025);ln=smooth(.0,.25,abs(((d/.018)%1)-.5));mix(w.astype(float),[.50,.44,.32],.95);mix(w*(1-ln),[.16,.12,.08],.8);mix(w*smooth(1.3,.4,np.hypot((x+ex)/.03,(y-ey-.005)/.03)),[.17,.008,.006],.9)
        if name=='undertaker':
            cl=(k=='vest');c[:]=np.where(cl[:,None],lum*np.array([[.55,.53,.55]])+.006,c)
        if name=='sack':
            h=k=='mask';weave=.82+.18*np.sign(np.sin(x*900)*np.sin(y*900));c[h]*=(weave*(.75+.5*noise(30)))[h][:,None];f=h*(z>ez-.05)
            mix(f*smooth(1.25,.75,np.hypot((ax-.036)/.021,(y-ey)/.018)*(1+.25*np.sin(np.arctan2(y-ey,ax-.036)*7))),[.008,.006,.005],.97)
            yy=my+.004+4*np.maximum(ax-.008,0)**2;mix(f*(ax<.062)*smooth(1.2,.8,abs(y-yy)/.0055),[.02,.006,.005],.95);st=(ax<.064)&(abs(((x/.0125)%1)-.5)<.15)&(abs(y-yy)<.016);mix(f*st,[.012,.01,.008],.9)
            mix(f*gore(3)*smooth(.06,.0,abs(y-my+.02))*smooth(.09,.04,ax),[.14,.008,.006],.85)
            cl=np.isin(k,('top',));c[:]=np.where(cl[:,None],np.clip(lum,.05,.3)*np.array([[.42,.36,.27]])*1.3,c);c[k=='legs']=(lum*np.array([[.55,.62,.75]]))[k=='legs'];mix((k=='apron')*gore(5),[.06,.006,.005],.85)
            mix((k=='skin')*smooth(W['LeftHand'][0]-.06,W['LeftHand'][0]+.07,ax),[.035,.026,.022],.88)
    return c
