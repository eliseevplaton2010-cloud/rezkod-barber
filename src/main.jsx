import React, { useEffect, useLayoutEffect, useMemo, useRef, useState, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, Environment, Lightformer, useGLTF } from '@react-three/drei'
import { Color } from 'three'
import { DotLottieReact } from '@lottiefiles/dotlottie-react'
import { Menu, X, Scissors, Check, Clock, Move } from 'lucide-react'
import '@fontsource/rubik-dirt/cyrillic-400.css'
import '@fontsource/rubik-dirt/latin-400.css'
import '@fontsource/permanent-marker/latin-400.css'
import '@fontsource/manrope/cyrillic-400.css'
import '@fontsource/manrope/cyrillic-700.css'
import '@fontsource/manrope/latin-400.css'
import '@fontsource/manrope/latin-700.css'
import './style.css'

const services = [
  { name: 'Мужская стрижка', price: 1800, time: '45 мин', desc: 'Форма, текстура, укладка. Всё по делу.' },
  { name: 'Стрижка машинкой', price: 1100, time: '30 мин', desc: 'Чёткие линии и чистые переходы.' },
  { name: 'Борода и контур', price: 1000, time: '30 мин', desc: 'Оформление бороды и горячее полотенце.' },
  { name: 'Стрижка + борода', price: 2500, time: '75 мин', desc: 'Полный апгрейд за один визит.' },
]
const looks = [
  { name: 'BUZZ CUT', subtitle: 'Минимум длины. Максимум характера.', desc: 'Минимальная длина и выразительный переход. Подойдёт тем, кто любит простоту и геометрию.', service: 1 },
  { name: 'TEXTURED CROP', subtitle: 'Улица диктует текстуру.', desc: 'Рваная текстура сверху и аккуратный фейд по бокам. Лёгкая укладка на каждый день.', service: 0 },
  { name: 'CLASSIC TAPER', subtitle: 'Старая школа. Новый почерк.', desc: 'Мягкий переход к вискам, объём и чёткая линия бороды. Выглядит собранно в любой ситуации.', service: 3 },
]
const links = [['#home','Главная'],['#cuts','Стрижки'],['#prices','Прайс'],['#about','О нас']]
const rub = n => new Intl.NumberFormat('ru-RU').format(n) + ' ₽'

const palettes = [
  { id: 'chrome', label: 'Хром', color: '#d1d6dc' },
  { id: 'pink', label: 'Бледно-розовый', color: '#f5c5d6' },
  { id: 'lime', label: 'Кислотно-зелёный', color: '#caff32' },
]
function storedPalette(){try{const saved=localStorage.getItem('britva-palette');return palettes.some(p=>p.id===saved)?saved:'lime'}catch{return 'lime'}}
function Razor({color,auto,motion}){
  const model=useRef()
  const {scene}=useGLTF('/models/razor.glb')
  const themedMaterials=useMemo(()=>{
    const materials=new Set()
    scene.traverse(obj=>{if(obj.isMesh){for(const m of (Array.isArray(obj.material)?obj.material:[obj.material])){if(m?.name?.startsWith('THEME |'))materials.add(m)}}})
    return [...materials]
  },[scene])
  useLayoutEffect(()=>{
    const next=new Color(color)
    for(const material of themedMaterials){material.color.copy(next);material.metalness=.97;material.envMapIntensity=1.15;material.needsUpdate=true}
  },[color,themedMaterials])
  useFrame(({clock},delta)=>{if(!model.current)return;if(auto&&!motion.current.dragging&&performance.now()>motion.current.until){model.current.rotation.y=(model.current.rotation.y+Math.min(delta,.25)*Math.PI*2/8)% (Math.PI*2)}model.current.rotation.x=.17+Math.sin(clock.elapsedTime*.5)*.075;model.current.position.y=.045+Math.sin(clock.elapsedTime*.9)*.055})
  return <group ref={model} rotation={[.17,.28,-.04]} position={[0,.045,0]} scale={1.04}><primitive object={scene} rotation={[Math.PI/2,0,0]} /></group>
}
const turntableFrames=48, turntableCols=8, turntableW=480, turntableH=384
function RazorPoster({palette,auto}){
  const canvas=useRef(), sprite=useRef(null), frame=useRef(0), lastFrame=useRef(-1), drag=useRef(null), pauseUntil=useRef(0)
  const [ready,setReady]=useState(false)
  const draw=()=>{const ctx=canvas.current?.getContext('2d');const img=sprite.current;if(!ctx||!img)return;const i=((Math.floor(frame.current)%turntableFrames)+turntableFrames)%turntableFrames;if(lastFrame.current===i)return;lastFrame.current=i;ctx.clearRect(0,0,turntableW,turntableH);ctx.drawImage(img,(i%turntableCols)*turntableW,Math.floor(i/turntableCols)*turntableH,turntableW,turntableH,0,0,turntableW,turntableH)}
  useEffect(()=>{let active=true;setReady(false);sprite.current=null;const img=new Image();img.onload=()=>{if(!active)return;sprite.current=img;lastFrame.current=-1;setReady(true);draw()};img.src=`/models/turntable-${palette}.webp`;return()=>{active=false}},[palette])
  useEffect(()=>{let id,previous=performance.now();const tick=now=>{const dt=Math.min(now-previous,250);previous=now;if(auto&&!drag.current&&now>pauseUntil.current)frame.current+=dt*turntableFrames/7500;draw();id=requestAnimationFrame(tick)};id=requestAnimationFrame(tick);return()=>cancelAnimationFrame(id)},[auto])
  function stop(e){if(drag.current?.id!==e.pointerId)return;drag.current=null;pauseUntil.current=performance.now()+1800}
  return <div className="razor-turntable" data-ready={ready} aria-label="Интерактивная модель бритвы: потяни влево или вправо" tabIndex={0}
    onPointerDown={e=>{if(!ready||e.button!==0)return;drag.current={id:e.pointerId,x:e.clientX,frame:frame.current};e.currentTarget.setPointerCapture(e.pointerId)}}
    onPointerMove={e=>{if(drag.current?.id!==e.pointerId)return;frame.current=drag.current.frame-(e.clientX-drag.current.x)*turntableFrames/Math.max(180,e.currentTarget.clientWidth);draw()}}
    onPointerUp={stop} onPointerCancel={stop} onLostPointerCapture={stop}
    onKeyDown={e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();frame.current+=e.key==='ArrowLeft'?-1:1;pauseUntil.current=performance.now()+1800;draw()}}}>
    {!ready&&<img className="razor-poster" src={`/models/razor-preview-${palette}.png`} alt="Складная шаветка с тремя отверстиями"/>}
    <canvas ref={canvas} width={turntableW} height={turntableH} aria-label="Бритва, вращение на 360 градусов" style={{visibility:ready?'visible':'hidden'}}/>
  </div>
}
function RazorOrbit({motion}){
  useEffect(()=>{const release=()=>{if(motion.current.dragging){motion.current.dragging=false;motion.current.until=performance.now()+1200}};window.addEventListener('pointerup',release);window.addEventListener('pointercancel',release);window.addEventListener('blur',release);return()=>{window.removeEventListener('pointerup',release);window.removeEventListener('pointercancel',release);window.removeEventListener('blur',release)}},[motion])
  return <OrbitControls enableZoom={false} enablePan={false} enableDamping dampingFactor={.09} onStart={()=>{motion.current.dragging=true;motion.current.until=0}} onEnd={()=>{motion.current.dragging=false;motion.current.until=performance.now()+1200}}/>
}
function canRender3D(){try{const canvas=document.createElement('canvas');const context=canvas.getContext('webgl2',{failIfMajorPerformanceCaveat:true});if(!context)return false;context.getExtension('WEBGL_lose_context')?.loseContext();return true}catch{return false}}
class RazorBoundary extends React.Component{
  constructor(props){super(props);this.state={failed:false}}
  static getDerivedStateFromError(){return {failed:true}}
  render(){return this.state.failed?this.props.fallback:this.props.children}
}
function RazorScene({color,palette,auto}){const [webgl]=useState(canRender3D);const motion=useRef({dragging:false,until:0});const poster=<RazorPoster palette={palette} auto={auto}/>;if(!webgl)return poster;return <RazorBoundary fallback={poster}><Canvas fallback={poster} camera={{position:[0,.1,7.3],fov:36}} dpr={[1,2]} gl={{antialias:true}}><ambientLight intensity={.6}/><directionalLight position={[3,4,5]} intensity={1.5}/><Suspense fallback={null}><Environment resolution={256}><Lightformer intensity={.95} color="white" position={[-1.9,.8,5]} rotation={[0,Math.PI,0]} scale={[3.2,4.5,1]}/><Lightformer intensity={4} color="white" position={[0,5,2]} rotation={[Math.PI/2,0,0]} scale={[8,2,1]}/><Lightformer intensity={3} color="white" position={[4,1,1]} rotation={[0,Math.PI/2,0]} scale={[2,6,1]}/><Lightformer intensity={2} color="#edf3ff" position={[-4,0,2]} rotation={[0,-Math.PI/2,0]} scale={[3,6,1]}/><Lightformer intensity={2.5} color="white" position={[0,-4,4]} rotation={[Math.PI/3,0,0]} scale={[8,1,1]}/><Lightformer intensity={1.5} color="white" position={[0,1,-4]} scale={[6,2,1]}/></Environment><Razor color={color} auto={auto} motion={motion}/><RazorOrbit motion={motion}/></Suspense></Canvas></RazorBoundary>}

function pageFromHash(){return links.some(([id])=>id===location.hash)?location.hash:"#home"}
function App(){
  const [menu,setMenu]=useState(false),[activeLook,setActiveLook]=useState(1),[booking,setBooking]=useState(false),[selected,setSelected]=useState(0),[day,setDay]=useState(''),[time,setTime]=useState(''),[name,setName]=useState(''),[phone,setPhone]=useState(''),[done,setDone]=useState(false)
  const [palette,setPalette]=useState(storedPalette),[page,setPage]=useState(pageFromHash),[autoSpin,setAutoSpin]=useState(true)
  const currentPalette=palettes.find(p=>p.id===palette)||palettes[2]
  useEffect(()=>{document.documentElement.dataset.palette=palette;try{localStorage.setItem('britva-palette',palette)}catch{}},[palette])
  const main=useRef(),dialog=useRef(), menuButton=useRef()
  const dates=Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()+i+1);return {value:d.toLocaleDateString('ru-RU',{day:'numeric',month:'long'}), label:d.toLocaleDateString('ru-RU',{weekday:'short'}), number:d.getDate()}})
  function openBooking(service=0){setSelected(service);setDone(false);setDay('');setTime('');setBooking(true);setMenu(false)}
  function jump(id){setMenu(false);if(id!==page){history.pushState(null,'',id);setPage(id)}else{window.scrollTo(0,0)}}
  useEffect(()=>{const sync=()=>{setPage(pageFromHash());setMenu(false)};window.addEventListener('popstate',sync);window.addEventListener('hashchange',sync);return()=>{window.removeEventListener('popstate',sync);window.removeEventListener('hashchange',sync)}},[])
  useLayoutEffect(()=>{window.scrollTo(0,0);setAutoSpin(true);document.title=(page==='#home'?'РЕЗКОД — Barber Club':links.find(([id])=>id===page)?.[1]+' — РЕЗКОД')},[page])
  useEffect(()=>{if(booking){dialog.current?.showModal()}else{dialog.current?.close()}},[booking])
  useEffect(()=>{const onKey=e=>{if(e.key==='Escape'){setMenu(false);setBooking(false)}};window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey)},[])
  useEffect(()=>{if(!menu)return;const t=setTimeout(()=>document.querySelector('.menu-panel a')?.focus(),70);return()=>clearTimeout(t)},[menu])
  return <div ref={main} className="site-shell">
    <header className="site-header"><a className="logo" href="#home" onClick={e=>{e.preventDefault();jump('#home')}}><Scissors size={29} strokeWidth={2.5}/><span>РЕЗКОД<small>BARBER CLUB</small></span></a><div className="header-actions"><button className="pill small primary" onClick={()=>openBooking()}>Записаться</button><button ref={menuButton} className="menu-button" aria-label={menu?'Закрыть меню':'Открыть меню'} aria-expanded={menu} aria-controls="site-menu" onClick={()=>setMenu(!menu)}>{menu?<X/>:<Menu/>}<span>МЕНЮ</span></button></div></header>
    {menu&&<><div className="menu-overlay" onClick={()=>{setMenu(false);menuButton.current?.focus()}}/><nav id="site-menu" className="menu-panel" aria-label="Меню сайта">{links.map(([id,label])=><a key={id} href={id} aria-current={page===id?"page":undefined} onClick={e=>{e.preventDefault();jump(id)}}>{label}</a>)}<button className="pill primary" onClick={()=>openBooking()}>Записаться</button></nav></>}
    <main className={page==="#home"?"page-main home-page":"page-main sub-page"} key={page}>
      {page==="#home"&&<><section id="home" className="hero"><div className="hero-art" role="img" aria-label="Модель с текстурной мужской стрижкой на фоне граффити"/><div className="hero-spray" aria-hidden="true">X</div><div className="hero-inner"><div className="hero-copy"><p className="kicker hero-reveal"><span className="slash">///</span> НЕ ПОД ГРЕБЁНКУ. ПОД ХАРАКТЕР.</p><h1 className="hero-reveal">СТРИГИ<br/><span>ПО-СВОЕМУ.</span></h1><p className="hero-lede hero-reveal">Не проси разрешения быть собой. Чистый фейд, чёткий контур и стиль, который невозможно игнорировать.</p><div className="hero-actions hero-reveal"><button className="pill primary" onClick={()=>openBooking()}>ЗАБРОНИРОВАТЬ КРЕСЛО <Scissors size={20}/></button><button className="text-button" onClick={()=>jump('#cuts')}>Смотреть стрижки</button></div></div><div className="hero-tag" aria-hidden="true">STAY<br/>SHARP!</div></div><div className="hero-bottom"><span>FADE / BEARD / STYLE</span><span className="hero-bottom-right">РАБОТАЕМ ЕЖЕДНЕВНО <span className="green">10:00–21:00</span></span></div></section>
      <div className="tape" aria-hidden="true"><div>{Array.from({length:8},(_,i)=><span key={i}>NO BAD HAIR DAYS <Scissors size={22}/> </span>)}</div></div></>}
      {page==="#cuts"&&<section className="section cuts reveal-section" id="cuts"><div className="section-top"><div><p className="kicker"><span className="slash">///</span> ХАРАКТЕР НЕ КОПИРУЮТ</p><h2>НЕ КАК <span className="green">У ВСЕХ.</span></h2></div><p>Не подстраивайся под стиль. Подстрой стиль под себя — выбери свой образ.</p></div><div className="look-grid">{looks.map((look,i)=><button type="button" className={'look-card '+(activeLook===i?'active':'')} key={look.name} onClick={()=>setActiveLook(i)} aria-pressed={activeLook===i}><div className={'look-photo look-'+i}><span className="look-check">{activeLook===i?<Check size={23}/>:<Scissors size={19}/>}</span></div><div className="look-caption"><h3>{look.name}</h3><span>{look.subtitle}</span></div></button>)}</div><div className="look-detail"><div><h3>{looks[activeLook].name}</h3><p>{looks[activeLook].desc}</p></div><button className="pill primary" onClick={()=>openBooking(looks[activeLook].service)}>Хочу такую стрижку</button></div></section>}
      {page==="#prices"&&<section id="prices" className="price-section reveal-section"><div className="section price-inner"><div className="price-intro"><p className="kicker"><span className="slash">///</span> ТОЧНОСТЬ В КАЖДОЙ ДЕТАЛИ</p><h2>ЧЁТКИЙ<br/><span className="green">ПРАЙС.</span></h2><p className="razor-quote">«У стиля есть острая сторона».</p><div className="pole-frame razor-frame"><RazorScene color={currentPalette.color} palette={palette} auto={autoSpin}/><span className="pole-help"><Move size={15}/> Крути стилем как хочешь.</span></div><button className="spin-toggle" type="button" aria-pressed={autoSpin} onClick={()=>setAutoSpin(a=>!a)}>{autoSpin?"Ⅱ Пауза":"▶ Вращать"}</button><div className="palette-controls" role="group" aria-label="Цвет стиля"><span className="palette-label">ЦВЕТ СТИЛЯ</span><div className="palette-swatches">{palettes.map(p=><button type="button" className={`palette-swatch swatch-${p.id}`} key={p.id} title={p.label} aria-label={p.label} aria-pressed={palette===p.id} onClick={()=>setPalette(p.id)}>{palette===p.id&&<Check size={18} strokeWidth={3}/>}</button>)}</div><span className="palette-name" aria-live="polite">{currentPalette.label}</span></div></div><div className="service-list">{services.map((service,i)=><button className="service" key={service.name} onClick={()=>openBooking(i)}><div><h3>{service.name}</h3><p>{service.desc}</p><small><Clock size={14}/> {service.time}</small></div><div className="service-cost"><strong>{rub(service.price)}</strong><span>Записаться</span></div></button>)}</div></div></section>}
      {page==="#about"&&<section className="section about reveal-section" id="about"><div className="about-copy"><p className="kicker"><span className="slash">///</span> ЗДЕСЬ СТРИГУТ ХАРАКТЕР</p><h2>НЕ ПРОСТО<br/> <span className="green">СТРИЖКА.</span></h2><p>Стиль не покупают — его создают. В БРИТВЕ уважают твой характер, а не тренды. Ты выходишь не другим человеком, а собой — только на новом уровне.</p><button className="pill primary" onClick={()=>openBooking()}>Занять кресло</button></div><div className="about-graphic"><div className="marker-word">GOOD<br/>HAIR.<br/><span>BAD<br/>ATTITUDE.</span></div><div className="lottie-sticker"><DotLottieReact src="/spark.json" autoplay loop/></div><Scissors className="huge-scissors" size={150} strokeWidth={1.3}/></div></section>}
    </main>
    {page!=="#home"&&<footer><div className="footer-inner"><a className="logo" href="#home" onClick={e=>{e.preventDefault();jump('#home')}}><Scissors size={29}/><span>РЕЗКОД<small>BARBER CLUB</small></span></a><span className="footer-note">Демо-концепт барбершопа</span></div></footer>}
    <dialog ref={dialog} className="booking-dialog" data-lenis-prevent onCancel={()=>setBooking(false)} onClick={e=>{if(e.target===dialog.current)setBooking(false)}}><div className="booking-content"><button className="close-dialog" onClick={()=>setBooking(false)} aria-label="Закрыть"><X/></button>{done?<div className="confirmed"><div className="confirmation-icon"><Check size={44}/></div><h2>ВЫБОР СДЕЛАН!</h2><p>{name}, вы выбрали {services[selected].name.toLowerCase()} на {day} в {time}.</p><p className="muted">Это демонстрация записи. Бронирование не отправлено барбершопу.</p><button className="pill primary" onClick={()=>setBooking(false)}>Готово</button></div>:<><p className="kicker"><span className="slash">///</span> ОНЛАЙН-ЗАПИСЬ</p><h2>ТВОЁ <span className="green">КРЕСЛО.</span></h2><form onSubmit={e=>{e.preventDefault();if(day&&time)setDone(true)}}><label className="form-label">Услуга</label><div className="booking-services">{services.map((s,i)=><button type="button" key={s.name} className={selected===i?'chosen':''} aria-pressed={selected===i} onClick={()=>setSelected(i)}>{s.name}<strong>{rub(s.price)}</strong></button>)}</div><label className="form-label">Дата</label><div className="date-grid">{dates.map(d=><button type="button" key={d.value} className={day===d.value?'chosen':''} aria-pressed={day===d.value} onClick={()=>{setDay(d.value);setTime('')}}><small>{d.label}</small>{d.number}</button>)}</div><label className="form-label">Время</label><div className="time-grid">{['10:00','11:30','13:00','14:30','16:00','17:30','19:00'].map(t=><button type="button" key={t} className={time===t?'chosen':''} aria-pressed={time===t} onClick={()=>setTime(t)}>{t}</button>)}</div><div className="form-fields"><label>Имя<input value={name} onChange={e=>setName(e.target.value)} required placeholder="Как тебя зовут?" autoComplete="given-name"/></label><label>Телефон<input type="tel" value={phone} onChange={e=>setPhone(e.target.value)} required placeholder="+7 …" autoComplete="tel"/></label></div><p className="demo-note">Демонстрационная форма — данные не отправляются.</p><button className="pill primary submit-booking" type="submit" disabled={!day||!time}>Подтвердить выбор · {rub(services[selected].price)}</button></form></>}</div></dialog>
  </div>
}
createRoot(document.getElementById('root')).render(<App/>)
