# Karakterleri SDF'ten üretir: pürüzsüz mesh + kemik ağırlıkları + AO
import numpy as np, base64, json
from skimage.measure import marching_cubes
import fast_simplification as fs
rng=np.random.default_rng(4)
V=lambda *a:np.array(a,float)
def cone(p,a,b,ra,rb,sq=(1,1,1)):
    s=np.array(sq,float); P=(p-a)/s; B=(b-a)/s
    t=np.clip((P@B)/max(B@B,1e-9),0,1)
    return (np.linalg.norm(P-t[:,None]*B,axis=1)-(ra+(rb-ra)*t))*s.min()
def ell(p,c,r):
    r=np.array(r,float); q=(p-c)/r; k=np.linalg.norm(q,axis=1); k2=np.linalg.norm(q/r,axis=1)
    return k*(k-1)/np.maximum(k2,1e-6)
def box(p,c,h,r):
    q=np.abs(p-c)-np.array(h)+r
    return np.linalg.norm(np.maximum(q,0),axis=1)+np.minimum(q.max(1),0)-r
def su(k,*d):
    r=d[0]
    for x in d[1:]:
        h=np.clip(.5+.5*(x-r)/k,0,1); r=x*(1-h)+r*h-k*h*(1-h)
    return r
def ssub(k,a,b): return -su(k,-a,b)
def ss(a,b,x):
    t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def noise(p,f,s=0):
    return (np.sin(p[:,0]*f+1.7+s+1.3*np.sin(p[:,1]*f*.7))*np.sin(p[:,1]*f*1.1+s+1.1*np.sin(p[:,2]*f*.8))+np.sin(p[:,2]*f*.9+2.1*s+np.sin(p[:,0]*f*.6)))*.5

def mk(cfg):
    H=cfg.get('H',1.0); hs=cfg.get('head',1.0); slim=cfg.get('slim',1.0)
    m=lambda x,y,z:V(x*H,y*H,z*H)
    J={'hips':m(0,.95,0),'spine':m(0,1.08,0),'chest':m(0,1.25,0),'neck':m(0,1.47,-.01),'head':m(0,1.535,0)}
    for s,n in((1,'L'),(-1,'R')):
        J['arm'+n]=m(.18*s*slim,1.405,0); J['fore'+n]=m(.295*s,1.155,-.012); J['hand'+n]=m(.385*s,.93,.02)
        J['thigh'+n]=m(.09*s,.9,0); J['shin'+n]=m(.1*s,.5,.008); J['foot'+n]=m(.105*s,.09,-.02)
    names=['hips','spine','chest','neck','head','armL','foreL','handL','armR','foreR','handR','thighL','shinL','footL','thighR','shinR','footR']
    idx={n:i for i,n in enumerate(names)}
    parts=[]
    nz=lambda q,f:noise(q/H,f)
    # ---- gövde
    def torso(q):
        d=su(.05*H,ell(q,m(0,1.28,-.004),np.array([.172*slim,.185,.118])*H),ell(q,m(0,1.07,.012),np.array([.158*slim*cfg.get('belly',1),.17,.128*cfg.get('belly',1)])*H),
              cone(q,m(-.145*slim,1.405,-.008),m(.145*slim,1.405,-.008),.06*H,.06*H),ell(q,m(0,.95,0),np.array([.162,.1,.122])*H))
        d=su(.03*H,d,cone(q,m(0,1.42,-.012),m(0,1.49,-.012),.075*H,.056*H))
        if cfg.get('female'): d=su(.04*H,d,ell(q,m(.06,1.27,.085),np.array([.06,.06,.05])*H),ell(q,m(-.06,1.27,.085),np.array([.06,.06,.05])*H))
        return d
    def sleeve(q,s,e=1.0):
        S,E,W=J['arm'+('L'if s>0 else'R')],J['fore'+('L'if s>0 else'R')],J['hand'+('L'if s>0 else'R')]
        f=cfg.get('arm',1)
        return su(.02*H,cone(q,S,E,.063*H*f,.05*H*f),cone(q,E,W,.05*H*f,.041*H*f))
    short=cfg.get('short')
    def jacket(q):
        t=torso(q)-.008*H
        t=np.maximum(t,(.93 if not short else .95)*H-q[:,1])
        wr=.0042*H*nz(q*V(.7,1.5,1),26)*(1-ss(1.2,1.4,q[:,1]/H)*.6)+.0035*H*np.sin(q[:,1]/H*75+nz(q,14)*2.2)*ss(1.12,.98,q[:,1]/H)
        if not short:
            t=su(.008*H,t+wr,np.maximum(np.abs(q[:,1]/H-.945)-.018,(torso(q)/H-.012))*H)
        else: t=t+wr*.7
        out=t
        for s in(1,-1):
            a=sleeve(q,s)-.004*H
            W=J['hand'+('L'if s>0 else'R')];E=J['fore'+('L'if s>0 else'R')];S=J['arm'+('L'if s>0 else'R')]
            if short:
                ax=(E-S)/np.linalg.norm(E-S); a=np.maximum(a-.012*H,(q-(S+(E-S)*.62))@ax)
            else:
                ax=(W-E)/np.linalg.norm(W-E); u=(q-W)@ax
                fold=.005*H*np.sin(((q-E)@ax)/H*95+nz(q,20)*2)*np.exp(-((q-E)@ax/H/.07)**2)
                a=np.maximum(a+fold+.003*H*nz(q*V(1,1.4,1),26),u-.0*H)
                a=su(.006*H,a,np.maximum(np.maximum(sleeve(q,s)-.002*H,u-.004*H),-u-.03*H))
            out=su(.03*H,out,a)
        if not short: # dik yaka
            r=np.linalg.norm((q-m(0,0,-.012))[:,[0,2]]*V(1,.95),axis=1)/H; y=q[:,1]/H
            col=np.maximum(np.maximum(np.abs(r-(.073+.08*(y-1.47)))-.009,np.abs(y-1.475)-.042-.0*r),-(np.abs(q[:,0]/H)+.012-(q[:,2]/H-.02)*.75*ss(1.40,1.53,y)-.012))*H
            vneck=(np.abs(q[:,0]/H)*1.0-(y-1.40)*.42)
            out=np.where(q[:,2]>0,np.maximum(out,-np.maximum(vneck*H*.9,-(q[:,2]-.0))),out)
            out=su(.012*H,out,col)
        else:
            r=np.linalg.norm((q-m(0,0,-.012))[:,[0,2]],axis=1)/H
            out=np.maximum(out,-(np.maximum(r-.07,1.45+(-.05)*(q[:,2]>0)*0-q[:,1]/H)*H))
            out=np.maximum(out,q[:,1]-1.475*H)
        return out
    parts.append(('jacket',2,jacket,(-.5,.5,.88,1.55,-.25,.25),.0088))
    if not short: parts.append(('shirt',6,lambda q:np.maximum(torso(q)-.0035*H,np.maximum(1.33*H-q[:,1],q[:,1]-1.465*H-.02*H*(q[:,2]<0))),(-.12,.12,1.3,1.52,-.15,.16),.008))
    # ---- bacak
    def legs(q,infl=0):
        d=ell(q,m(0,.945,0),np.array([.155,.095,.118])*H)
        for s,n in((1,'L'),(-1,'R')):
            T,K,F=J['thigh'+n],J['shin'+n],J['foot'+n]
            d=su(.022*H,d,su(.02*H,cone(q,T,K,.083*H,.058*H),cone(q,K,F+m(0,-.02,0),.058*H,.047*H)))
        return d
    shorts=cfg.get('shorts')
    def pants(q):
        y=q[:,1]/H
        d=legs(q)+(.0032*H*nz(q*V(1,1.5,1),24))
        for n in'LR':
            K=J['shin'+n]; d=d+.004*H*np.sin((y-.5)*110+nz(q,18)*2)*np.exp(-((y-.5)/.06)**2)*.5*(np.sign(q[:,0])==np.sign(K[0]))
        if shorts: return np.maximum(d-.014*H,np.maximum(.56*H-q[:,1],q[:,1]-1.0*H))
        d=d-.008*H*ss(.3,.08,y)
        d=d+.004*H*np.sin(y*150+nz(q,22)*2.5)*ss(.26,.1,y)
        return np.maximum(d,np.maximum(.055*H-q[:,1],q[:,1]-1.0*H))
    parts.append(('pants',3,pants,(-.25,.25,.04,1.03,-.18,.18),.0088))
    if shorts: parts.append(('legskin',0,lambda q:np.maximum(legs(q)+.012*H,np.maximum(.06*H-q[:,1],q[:,1]-.62*H)),(-.2,.2,.04,.65,-.15,.15),.009))
    def shoe(q):
        d=None
        for s,n in((1,'L'),(-1,'R')):
            F=J['foot'+n]; x=F[0]/H
            a=su(.03*H,cone(q,m(x,.062,-.035),m(x+.006*s,.052,.1),.044*H,.041*H,(1,.85,1)),cone(q,m(x,.07,-.02),m(x,.12,-.022),.046*H,.043*H),ell(q,m(x+.006*s,.05,.12),np.array([.047,.036,.058])*H))
            a=np.maximum(a,.03*H-q[:,1]); d=a if d is None else np.minimum(d,a)
        return d
    def sole(q):
        d=None
        for s,n in((1,'L'),(-1,'R')):
            x=J['foot'+n][0]/H
            a=np.maximum(su(.03*H,cone(q*V(1,0,1),m(x,0,-.035),m(x,0,-.02),.05*H,.048*H),cone(q*V(1,0,1),m(x+.004*s,0,.06),m(x+.007*s,0,.125),.05*H,.053*H)),np.abs(q[:,1]-.018*H)-.018*H)
            d=a if d is None else np.minimum(d,a)
        return d-.002*H
    parts+= [('shoe',4,shoe,(-.2,.2,.0,.2,-.12,.22),.007),('sole',5,sole,(-.2,.2,-.02,.06,-.12,.22),.007)]
    # ---- eller
    def hand(q):
        d=None
        for s,n in((1,'L'),(-1,'R')):
            W=J['hand'+n];E=J['fore'+n]; ax=(W-E)/np.linalg.norm(W-E); fw=V(0,0,1)-ax*ax[2]; fw/=np.linalg.norm(fw); sd=np.cross(ax,fw)*s
            at=lambda a,b,c:W+(ax*a+fw*b+sd*c)*H
            a=su(.012*H,cone(q,at(-.04,0,0),at(.02,0,0),.027*H,.025*H),cone(q,at(.03,.014,0),at(.03,-.014,0),.024*H,.023*H),cone(q,at(.06,.02,0),at(.06,-.02,0),.017*H,.016*H))
            for i,f in enumerate((.026,.009,-.008,-.025)):
                L=(.05,.058,.054,.042)[i]
                a=su(.006*H,a,cone(q,at(.07,f,0),at(.07+L*.5,f,-.004),.0105*H,.0098*H),cone(q,at(.07+L*.5,f,-.004),at(.07+L*.9,f,-.02),.0098*H,.0088*H))
            a=su(.01*H,a,cone(q,at(.02,.026,-.004),at(.052,.046,-.012),.0125*H,.011*H),cone(q,at(.052,.046,-.012),at(.078,.046,-.02),.011*H,.0095*H))
            if short: a=su(.01*H,a,np.maximum(sleeve(q,s)+.008*H,-((q-J['arm'+n])@((E-J['arm'+n])/np.linalg.norm(E-J['arm'+n])))+.05*H))
            d=a if d is None else np.minimum(d,a)
        return d
    parts.append(('hand',0,hand,(-.5,.5,.74,(1.4 if short else 1.0),-.12,.14),.0066 if not short else .009))
    # ---- kafa (yerel koordinat: h(q))
    hc=J['head']; S=H*hs*1.1
    L=lambda q:(q-hc)/S
    kid=cfg.get('kid')
    def headf(q):
        p=L(q); a=np.abs(p[:,0]); P=np.c_[a,p[:,1],p[:,2]]
        jw=cfg.get('jaw',1)
        d=su(.03,ell(p,V(0,.125,-.008),(.086,.105,.1)),ell(p,V(0,.055,.022),(.064*jw,.072,.07)),ell(p,V(0,.012,.052),(.034*jw,.026,.03)))
        d=su(.02,d,ell(P,V(.045,.07,.05),(.032,.03,.035)))
        d=su(.016,d,cone(P,V(0,.142,.083),V(.045,.142,.068),.013,.012))
        d=ssub(.014,d,ell(P,V(.034,.117,.1),(.022,.0155,.021)))
        ns=cfg.get('nose',1)
        d=su(.011,d,cone(p,V(0,.122,.085),V(0,.083,.105+.008*ns),.0085*ns,.0145*ns),ell(P,V(.0125*ns,.077,.098),V(.0105,.009,.012)*ns))
        d=su(.008,d,cone(P,V(0,.0475,.089),V(.019,.0485,.08),.0075,.005),cone(P,V(0,.036,.087),V(.016,.038,.079),.0085,.006))
        d=ssub(.005,d,cone(P,V(0,.0415,.1),V(.027,.0475,.086),.0024,.002))
        d=su(.006,d,np.maximum(ell(P,V(.034,.1165,.07),(.0205,.0205,.0205)),-(p[:,1]-.1205)))
        d=su(.005,d,np.maximum(ell(P,V(.034,.1165,.07),(.0195,.0195,.0195)),(p[:,1]-.1085)))
        ear=ssub(.008,ell(P,V(.092,.1,-.006),(.012,.031,.02)),ell(P,V(.104,.102,.0),(.009,.02,.012)))
        d=su(.008,d,ear)
        n=cone(q,J['neck']-m(0,.06,0),hc+V(0,.04,-.012)*S,.052*H*cfg.get('neck',1),.05*S*cfg.get('neck',1))
        return su(.018*S,d*S,n)
    parts.append(('head',0,headf,(-.17,.17,1.37,1.9,-.17,.2),.0046))
    def hairf(q):
        p=L(q); a=np.abs(p[:,0]); P=np.c_[a,p[:,1],p[:,2]]; y,z=p[:,1],p[:,2]
        st=cfg['hair']
        base=ell(p,V(0,.127,-.01),(.094,.113,.109))
        ang=np.arctan2(p[:,0],p[:,2]+.0)
        if st=='mehmet':
            cut=.065+.112*ss(-.015,.062,z)+.012*ss(.03,.07,a)*ss(.02,.05,z)
            vol=su(.02,base,ell(p,V(.006,.218,.03),(.068,.03,.062)),ell(p,V(0,.19,-.03),(.085,.055,.085)))
            d=vol+.0026*np.sin(p[:,0]*260+z*50+6*np.sin(y*30))+.0015*np.sin(p[:,0]*520+y*90)
            d=ssub(.006,d,y-cut)
            d=su(.006,d,cone(P,V(.0865,.135,.012),V(.083,.078,.016),.0085,.004,(1,1,1.7)))
        elif st=='curly':
            cut=.085+.085*ss(-.01,.06,z)
            d=su(.02,ell(p,V(0,.14,-.012),(.102,.118,.114)),ell(p,V(0,.225,.02),(.08,.035,.075)))
            d=d-.0085*np.sin(p[:,0]*120+np.sin(y*70))*np.sin(y*125+np.sin(z*80))*np.sin(z*118+1)-.003
            d=ssub(.008,d,y-cut)
        elif st=='bun':
            cut=.04+.135*ss(-.01,.06,z)+.015*ss(.02,.06,a)*ss(.03,.06,z)
            d=base-.003+.002*np.sin(ang*46+y*40); d=ssub(.008,d,y-cut)
            d=su(.014,d,ell(p,V(0,.215,-.095),(.044,.042,.042))+.003*np.sin(p[:,0]*230+y*160))
        else:
            cut=.085+.1*ss(-.01,.06,z)
            d=base-.002+.002*np.sin(p[:,0]*240+z*90); d=su(.014,d,ell(p,V(0,.222,.02),(.07,.026,.07))); d=ssub(.006,d,y-cut)
        return d*S
    parts.append(('hair',1,hairf,(-.18,.18,1.5,2.0,-.22,.18),.0052))
    def browf(q):
        p=L(q);P=np.c_[np.abs(p[:,0]),p[:,1],p[:,2]]
        b=cfg.get('brow',1)
        d=su(.004,cone(P,V(.016,.1475,.0955),V(.036,.15,.09),.0048*b,.0055*b),cone(P,V(.036,.15,.09),V(.057,.139,.071),.0055*b,.003*b))
        if cfg.get('mous'):
            mu=su(.01,cone(P,V(.004,.064,.102),V(.026,.0575,.0965),.0115,.0108),cone(P,V(.026,.0575,.0965),V(.045,.046,.0775),.0108,.0055))
            d=np.minimum(d,mu+.0016*np.sin(P[:,0]*330+P[:,1]*120))
        else: d=d
        return d*S
    parts.append(('brow',8,browf,(-.1,.1,1.55,1.78,.02,.18),.0036))
    parts.append(('eye',7,lambda q:(ell(np.c_[np.abs(L(q)[:,0]),L(q)[:,1:]],V(.034,.1165,.07),(.0178,.0178,.0178)))*S,(-.08,.08,1.6,1.76,.02,.16),.0042))
    allf=[p[2] for p in parts]
    out=dict(pos=[],nor=[],part=[],ao=[],si=[],sw=[],tri=[]); base=0
    for name,pid,f,b,res in parts:
        res=res*H*cfg.get('res',1)
        b=np.array(b)*H
        if kid or hs!=1:
            if name in('head','hair','brow','eye'):
                c=hc[1]; b=np.array([b[0]*1.5,b[1]*1.5,c-.12*S,c+.33*S,b[4]*1.6,b[5]*1.6])
        ax=[np.arange(b[2*i],b[2*i+1]+res,res) for i in range(3)]
        G=np.stack(np.meshgrid(*ax,indexing='ij'),-1).reshape(-1,3)
        d=f(G).reshape([len(a) for a in ax]); d=np.pad(d,1,constant_values=.05)
        v,t,_,_=marching_cubes(d,0); v=(v-1)*res+V(b[0],b[2],b[4])
        red={'jacket':.72,'pants':.8,'hand':.68,'head':.62,'hair':.68,'sole':.85,'shoe':.75,'shirt':.85,'eye':.5,'brow':.5,'legskin':.75}[name]
        v,t=fs.simplify(v.astype(np.float32),t.astype(np.int32)[:,::-1].copy(),red); v=v.astype(float)
        e=.0025*H; n=np.stack([f(v+e*np.eye(3)[i])-f(v-e*np.eye(3)[i]) for i in range(3)],1); n/=np.linalg.norm(n,axis=1)[:,None]+1e-9
        # yüz yönü kontrolü
        fn=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]); 
        if (fn*n[t[:,0]]).sum()<0: t=t[:,::-1]
        ao=np.ones(len(v))
        for dist,w in((.015,.35),(.04,.35),(.09,.3)):
            q=v+n*dist*H; m0=np.min([g(q) for g in allf],0); ao-=w*np.clip(1-m0/(dist*H),0,1)
        # ağırlıklar
        W=np.zeros((len(v),17))
        def seg(a,b_): return np.maximum(cone(v,a,b_,0,0),1e-4)
        def limb(chain):
            D=np.stack([seg(*c[1]) for c in chain],1); w=1/D**5; w/=w.sum(1)[:,None]
            R=np.zeros((len(v),17))
            for k,c in enumerate(chain): R[:,idx[c[0]]]+=w[:,k]
            return R
        sd='L'; left=v[:,0]>0
        def arm(n): 
            W_=J['hand'+n];E=J['fore'+n]; tip=W_+(W_-E)*.6
            return limb([('arm'+n,(J['arm'+n],E)),('fore'+n,(E,W_)),('hand'+n,(W_,tip))])
        def leg(n):
            F=J['foot'+n]
            return limb([('thigh'+n,(J['thigh'+n],J['shin'+n])),('shin'+n,(J['shin'+n],F+V(0,.04*H,0))),('foot'+n,(F-V(0,.04*H,0),F+m(0,-.05,.1)))])
        if name in('head',):
            y=v[:,1]; k=ss(J['neck'][1]+.02*H,hc[1]+.035*S,y); W[:,4]=k; W[:,3]=1-k
        elif name in('hair','brow','eye'): W[:,4]=1
        elif name in('jacket','shirt'):
            y=v[:,1]/H
            T=np.zeros_like(W); a=ss(.98,1.1,y); b2=ss(1.14,1.28,y); c3=ss(1.46,1.56,y)*.5
            T[:,0]=1-a; T[:,1]=a*(1-b2); T[:,2]=a*b2*(1-c3); T[:,3]=a*b2*c3
            for nn,s in(('L',1),('R',-1)):
                dt=torso(v); da=sleeve(v,s); k=ss(-.028*H,.03*H,dt-da)*(np.sign(v[:,0])==s)
                Sx=J['arm'+nn]; k=k*ss(-.045*H,.05*H,(v-Sx)@((J['fore'+nn]-Sx)/np.linalg.norm(J['fore'+nn]-Sx))+ .012*H)
                T=T*(1-k)[:,None]+arm(nn)*k[:,None]
            W=T
        elif name=='hand': W=np.where(left[:,None],arm('L'),arm('R'))
        elif name in('pants','legskin'):
            A=np.where(left[:,None],leg('L'),leg('R')); A[:,[13,16]]*=.15
            k=ss(.97,.83,v[:,1]/H)[:,None]; mid=ss(0,.03,np.abs(v[:,0])/H)[:,None]
            B=np.where(left[:,None],leg('R'),leg('L')); A=A*(.5+.5*mid)+B*(.5-.5*mid)
            W=A*k; W[:,0]+=1-k[:,0]
        else:
            W[left,13]=1; W[~left,16]=1
        W/=W.sum(1)[:,None]+1e-9
        o=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,o,1); w/=w.sum(1)[:,None]
        for k,x in(('pos',v),('nor',n),('part',np.full(len(v),pid)),('ao',np.clip(ao,0,1)),('si',o),('sw',w),('tri',t+base)): out[k].append(x)
        base+=len(v)
    O={k:np.concatenate(x) for k,x in out.items()}
    e=lambda a:base64.b64encode(a.tobytes()).decode()
    n=len(O['pos']); print(cfg['name'],n,'v',len(O['tri']),'t')
    W8=np.round(O['sw']*255).astype(int); W8[:,0]+=255-W8.sum(1)
    return dict(n=n,pos=e(np.round(O['pos']*16000).astype('<i2')),nor=e(np.round(O['nor']*127).astype('i1')),pa=e(np.c_[O['part'],np.round(O['ao']*255)].astype('u1')),
      si=e(O['si'].astype('u1')),sw=e(W8.astype('u1')),tri=e(O['tri'].astype('<u2' if n<65536 else '<u4')),H=H,S=S,J=[[round(float(x),4) for x in J[k]] for k in names],names=names,short=bool(short))
C=[dict(name='mehmet',hair='mehmet',mous=1,brow=1.25,belly=1.06,nose=1.12,jaw=1.1,head=1.14,neck=1.08,slim=1.05),
   dict(name='kid',H=.66,head=1.42,hair='curly',short=1,shorts=1,kid=1,nose=.75,arm=.86,slim=.92,jaw=.95,neck=.85,res=1.5),
   dict(name='woman',H=.95,head=1.05,hair='bun',short=1,female=1,slim=.88,arm=.8,nose=.8,jaw=.9,neck=.85,brow=.8,res=1.55),
   dict(name='guy',H=1.02,head=1.04,hair='short',short=1,shorts=1,nose=1,res=1.55)]
import sys
D={c['name']:mk(c) for c in C}
open('src/humans.data.js','w').write('export default '+json.dumps(D))
