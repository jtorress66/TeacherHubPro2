// The films' look: a sky with depth, glass panels lit by the brand's blue and lime, and every
// movement as a CSS animation that the camera can set to an exact moment.

/** How long a scene takes to leave, over the next one's arrival. */
export const leaveSeconds = 0.7;

export const styles = `
*{box-sizing:border-box;margin:0}
html,body{width:1280px;height:720px;overflow:hidden;background:#05070f}
body{font-family:'Manrope Variable','Noto Sans SC','WenQuanYi Zen Hei','Microsoft YaHei',sans-serif;color:#f8fafc;
  --lime:#c4f07a;--blue:#8fb0ff}
h1,.clock{font-family:'Playfair Display','Noto Serif SC','WenQuanYi Zen Hei','Microsoft YaHei',serif;font-weight:700;letter-spacing:-.012em}
.world,.scene,.scene>div,.rig,.veil,.scrim,canvas{position:absolute;inset:0}
.sky{position:absolute;inset:0;opacity:0}
.sky-night{background:radial-gradient(120% 90% at 50% 118%,#27346e 0%,transparent 60%),linear-gradient(#04060f,#0b1230 70%,#141c46)}
.sky-dawn{background:radial-gradient(70% 60% at 50% 104%,#ffd08a 0%,#ff8d6b 28%,transparent 70%),linear-gradient(#101a4d,#4b3a94 52%,#c8638d 86%,#ff9f72)}
.sky-day{background:radial-gradient(60% 70% at 12% 4%,hsl(calc(224 + var(--hue)) 92% 58%) 0%,transparent 64%),
  radial-gradient(60% 70% at 96% 100%,hsl(calc(84 + var(--hue)) 62% 40%) 0%,transparent 62%),
  radial-gradient(70% 60% at 88% 2%,hsl(calc(262 + var(--hue)) 74% 52%) 0%,transparent 62%),
  linear-gradient(160deg,#0f1f5c,#132a6b 55%,#0d3b4d)}
.aurora{position:absolute;inset:-30%;opacity:.55;mix-blend-mode:screen;
  background:radial-gradient(34% 26% at 32% 40%,hsl(calc(215 + var(--hue)) 95% 62%/.75),transparent 70%),
   radial-gradient(30% 24% at 68% 56%,hsl(calc(285 + var(--hue)) 85% 62%/.6),transparent 70%),
   radial-gradient(26% 20% at 52% 72%,hsl(calc(90 + var(--hue)) 80% 60%/.45),transparent 70%);
  animation:aurora 34s ease-in-out infinite alternate}
@keyframes aurora{from{transform:rotate(-9deg) translate(-5%,-3%) scale(1)}to{transform:rotate(12deg) translate(6%,5%) scale(1.22)}}

.scene{transform-origin:50% 54%;animation:leave ${String(leaveSeconds)}s cubic-bezier(.6,0,.9,.5) calc(var(--s)*1s) both}
@keyframes leave{from{transform:none;opacity:1}55%{opacity:.75}to{transform:scale(1.75);opacity:0}}
.rig{perspective:1500px;perspective-origin:50% 44%}
.arrive,.orbit,.dive,.ring,.ring-arrive{position:absolute;transform-style:preserve-3d}
.arrive,.orbit,.ring-arrive{inset:0}

.arrive{animation:arrive 1.25s cubic-bezier(.12,.78,.16,1) both}
@keyframes arrive{from{transform:translate3d(calc(var(--side)*380px),150px,-2300px) rotateY(calc(var(--side)*-48deg)) rotateX(16deg);opacity:0}
  22%{opacity:1}to{transform:none;opacity:1}}
.orbit{transform-origin:640px 414px;animation:orbit calc(var(--s)*1s + ${String(leaveSeconds)}s) cubic-bezier(.3,.1,.5,1) both}
@keyframes orbit{from{transform:rotateY(calc(var(--side)*15deg)) rotateX(8deg)}to{transform:rotateY(calc(var(--side)*-4deg)) rotateX(1.5deg)}}
.dive{animation:none calc(var(--s)*1s) linear both}
.panel{position:absolute;inset:0;border-radius:14px;overflow:hidden;background:#0e131d;
  box-shadow:0 0 0 1px rgb(255 255 255/.22),0 0 0 6px rgb(255 255 255/.06),0 46px 90px -18px rgb(2 6 23/.75),0 0 110px rgb(110 150 255/.45);
  animation:breathe calc(var(--s)*1s + 1s) linear both}
@keyframes breathe{from{transform:scale(1)}to{transform:scale(1.045)}}
.phone .panel{border-radius:36px;border:8px solid #0b0f1a;box-shadow:0 0 0 2px rgb(255 255 255/.32),0 46px 90px -18px rgb(2 6 23/.8),0 0 120px rgb(110 150 255/.55)}
.shot{display:block;width:100%;height:100%;object-fit:cover;object-position:top}
.sheen{position:absolute;inset:-40%;background:linear-gradient(105deg,transparent 42%,rgb(255 255 255/.28) 50%,transparent 58%);animation:sheen 1.3s ease-in-out .45s both}
@keyframes sheen{from{transform:translateX(-75%)}to{transform:translateX(75%)}}
.spot{position:absolute;border-radius:8px;
  box-shadow:0 0 0 calc(3px*var(--k)) var(--lime),0 0 calc(34px*var(--k)) calc(5px*var(--k)) rgb(196 240 122/.75),0 0 0 2000px rgb(4 8 20/.42);
  animation:spot .6s ease both}
@keyframes spot{from{opacity:0;transform:scale(1.14)}to{opacity:1;transform:none}}
.pointer{position:absolute;left:var(--px);top:var(--py);filter:drop-shadow(0 6px 10px rgb(2 6 23/.6));animation:pointer 3.2s cubic-bezier(.3,.7,.2,1) both}
@keyframes pointer{from{transform:translate(420px,270px);opacity:0}9%{opacity:1}30%{transform:none;opacity:1}82%{transform:none;opacity:1}to{transform:translate(0,14px);opacity:0}}
.pointer i{position:absolute;left:-26px;top:-28px;width:60px;height:60px;border-radius:50%;border:4px solid var(--lime);animation:tap .7s ease-out both}
@keyframes tap{from{transform:scale(.1);opacity:0}20%{opacity:1}to{transform:scale(1.7);opacity:0}}

.scrim{background:linear-gradient(rgb(9 18 58) 0,rgb(9 18 58/.96) 14%,rgb(9 18 58/.55) 20%,transparent 27%);animation:soft-in .8s ease var(--dive) both}
@keyframes soft-in{from{opacity:0}to{opacity:1}}
.headline{position:absolute;left:60px;right:60px;top:30px;text-align:center;font-size:52px;line-height:1.12;text-wrap:balance;text-shadow:0 4px 26px rgb(2 6 23/.65);perspective:700px}
.phone .headline{left:682px;right:64px;top:50%;translate:0 -50%;text-align:left;font-size:62px}
.phone .scrim{background:linear-gradient(90deg,transparent 40%,rgb(6 12 38/.62) 62%)}
.word{display:inline-block;transform-origin:50% 100%;animation:word .7s cubic-bezier(.16,.9,.2,1.12) both}
@keyframes word{from{opacity:0;transform:translateY(46px) rotateX(-75deg) scale(.86)}to{opacity:1;transform:none}}
.glow{background:linear-gradient(96deg,#dff7a8,var(--lime) 45%,#86d8ff);-webkit-background-clip:text;background-clip:text;color:transparent;text-shadow:none;padding-bottom:.12em;margin-bottom:-.12em}

.centre{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 110px}
.big{font-size:78px;line-height:1.08;text-wrap:balance;text-shadow:0 6px 40px rgb(2 6 23/.75);perspective:800px}
.big.long{font-size:62px}
.mark{width:112px;height:112px;margin-bottom:22px;filter:drop-shadow(0 0 34px rgb(255 255 255/.75));animation:mark 1.1s cubic-bezier(.2,1.5,.4,1) .15s both}
@keyframes mark{from{opacity:0;transform:scale(.1) rotate(-50deg)}to{opacity:1;transform:none}}
.name{margin-top:20px;font-size:34px;font-weight:800;letter-spacing:.01em;animation:soft .8s ease 1.5s both}
@keyframes soft{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}

.clock{font-size:148px;line-height:1;color:#dbe4ff;text-shadow:0 0 60px rgb(120 150 255/.7);animation:clock 1.5s ease both}
@keyframes clock{from{opacity:0;letter-spacing:.3em}to{opacity:1;letter-spacing:-.012em}}
.night .big{font-size:50px;margin-top:16px;color:#c7d2fe}
.night{transform-origin:50% 50%;animation:nightpush calc(var(--s)*1s + 1s) linear both}
@keyframes nightpush{from{transform:scale(1)}to{transform:scale(1.13)}}
.paper{position:absolute;width:0;height:0;animation:paper 1.15s cubic-bezier(.12,.8,.2,1) both}
@keyframes paper{from{opacity:0;transform:scale(4.2) rotate(calc(var(--turn)*5));filter:blur(9px)}to{opacity:1;transform:rotate(var(--turn));filter:none}}
.paper-in{position:absolute;left:-128px;top:-74px;width:256px;padding:20px 22px 22px;border-radius:10px;background:linear-gradient(170deg,#f8faff,#cfd9f7);color:#111a3a;box-shadow:0 26px 60px -8px rgb(2 6 23/.85);animation:bob 4.6s ease-in-out infinite alternate}
@keyframes bob{from{transform:translateY(-9px) rotate(-1.6deg)}to{transform:translateY(11px) rotate(1.8deg)}}
.paper b{display:block;font-size:23px;line-height:1.2;margin-bottom:12px}
.paper s{display:block;height:7px;border-radius:4px;background:#9fb0dc;margin-top:9px}.paper s:nth-of-type(2){width:84%}.paper s:nth-of-type(3){width:58%}

.sun{position:absolute;left:50%;top:104%;width:260px;height:260px;margin:-130px;border-radius:50%;background:#fff3cf;box-shadow:0 0 140px 80px rgb(255 214 140/.9),0 0 420px 220px rgb(255 160 110/.6);animation:sun calc(var(--s)*1s) cubic-bezier(.15,.7,.3,1) both}
@keyframes sun{from{transform:translateY(240px) scale(.6)}to{transform:translateY(-64px) scale(1.15)}}
.rays{position:absolute;left:50%;top:100%;width:2200px;height:2200px;margin:-1100px;opacity:.5;
  background:repeating-conic-gradient(rgb(255 236 190/.34) 0 5deg,transparent 5deg 15deg);-webkit-mask:radial-gradient(circle,#000 8%,transparent 62%);mask:radial-gradient(circle,#000 8%,transparent 62%);animation:rays calc(var(--s)*1s + 1s) linear both}
@keyframes rays{from{transform:rotate(0) scale(.3);opacity:0}30%{opacity:.6}to{transform:rotate(16deg) scale(1.1);opacity:.5}}

.ring-arrive{animation:ringin 1.5s cubic-bezier(.12,.78,.16,1) both}
@keyframes ringin{from{transform:translateZ(-2600px) rotateX(-34deg);opacity:0}25%{opacity:1}to{transform:translateZ(-330px) rotateX(0deg);opacity:1}}
.ring{left:640px;top:-2px;width:0;height:0;animation:ring calc(var(--s)*1s + 1s) cubic-bezier(.2,.4,.5,.9) both}
.ring.lower{top:742px;animation-name:ring-back}
@keyframes ring-back{from{transform:rotateY(80deg)}to{transform:rotateY(-52deg)}}
@keyframes ring{from{transform:rotateY(-95deg)}to{transform:rotateY(38deg)}}
.ring-card{position:absolute;width:560px;height:350px;border-radius:12px;overflow:hidden;box-shadow:0 0 0 1px rgb(255 255 255/.3),0 0 70px rgb(110 150 255/.5)}
.ring .ring-card{backface-visibility:hidden}
.ring-card.phone{width:200px;height:433px;border-radius:22px}
.veil{background:radial-gradient(62% 58% at 50% 50%,rgb(5 10 32/.8) 0%,rgb(5 10 32/.42) 55%,rgb(5 10 32/0) 100%)}
.kicker{display:flex;align-items:center;gap:12px;margin-bottom:20px;font-weight:800;font-size:20px;letter-spacing:.12em;text-transform:uppercase;color:var(--lime);animation:soft .7s ease .15s both}
.kicker img{width:42px;height:42px}
.under{margin-top:26px;padding:11px 26px;border-radius:999px;font-weight:700;font-size:25px;background:rgb(255 255 255/.13);box-shadow:inset 0 0 0 1px rgb(255 255 255/.32);animation:soft .7s cubic-bezier(.2,1.2,.4,1) both}
.foot{position:absolute;left:0;right:0;bottom:22px;text-align:center;font-size:15px;color:#e2e8f0;animation:soft .8s ease .8s both}
.foot span{padding:5px 14px;border-radius:999px;background:rgb(5 10 32/.78)}

.wall{position:absolute;left:50%;top:50%;width:3080px;display:grid;grid-template-columns:repeat(8,1fr);gap:22px;margin:-800px 0 0 -1540px;transform-origin:50% 50%;animation:wall calc(var(--s)*1s + 1s) cubic-bezier(.12,.7,.25,1) both}
@keyframes wall{from{transform:translateZ(1050px) rotateX(4deg) rotateZ(0)}to{transform:translateZ(-1050px) rotateX(34deg) rotateZ(-9deg)}}
.tile{display:block;width:100%;border-radius:12px;box-shadow:0 0 0 1px rgb(255 255 255/.25),0 0 40px rgb(110 150 255/.35)}
.week .prompt{position:absolute;left:50%;top:128px;width:900px;margin-left:-450px;height:72px;padding:0 30px;display:flex;align-items:center;border-radius:36px;font-size:27px;font-weight:700;white-space:pre;overflow:hidden;color:#0f172a;background:#fff;box-shadow:0 0 0 7px rgb(143 176 255/.3),0 0 90px rgb(120 160 255/.8);animation:cta .7s cubic-bezier(.2,1.3,.4,1) .1s both}
.prompt span{animation:letter .01s linear both}@keyframes letter{from{opacity:0}to{opacity:1}}
.prompt em{display:none}
.flash{position:absolute;left:50%;top:164px;width:20px;height:20px;margin:-10px;border-radius:50%;background:radial-gradient(circle,#fff,rgb(190 215 255/.7) 40%,transparent 70%);animation:flash 1s ease-out both}
@keyframes flash{from{opacity:0;transform:scale(1)}12%{opacity:.95}to{opacity:0;transform:scale(90)}}
.deck{position:absolute;left:640px;top:438px;width:0;height:0;transform-style:preserve-3d;animation:deck calc(var(--s)*1s + 1s) ease-in-out both}
@keyframes deck{from{transform:rotateX(16deg) rotateY(-10deg)}to{transform:rotateX(2deg) rotateY(8deg)}}
.day{position:absolute;left:-104px;top:-172px;width:208px;height:344px;animation:day .95s cubic-bezier(.14,.9,.2,1.05) both}
@keyframes day{from{opacity:0;transform:translate3d(0,-300px,-200px) rotateX(-80deg) scale(.2)}to{opacity:1;transform:translate3d(var(--x),0,var(--away)) rotateY(var(--lean))}}
.day>div{position:absolute;inset:0;padding:20px 18px;border-radius:20px;background:linear-gradient(165deg,rgb(255 255 255/.97),rgb(214 226 255/.95));color:#0f1a3d;box-shadow:0 34px 70px -10px rgb(2 6 23/.7),0 0 60px rgb(143 176 255/.5);animation:bob 4.2s ease-in-out infinite alternate}
.day b{display:block;font-size:25px;font-weight:800;margin-bottom:12px}
.day ul{list-style:none;padding:0}
.day li{display:flex;align-items:center;gap:10px;margin-top:9px;padding:9px 10px;border-radius:11px;background:rgb(29 78 216/.09);font-weight:700;font-size:17px;line-height:1.15;animation:soft .5s cubic-bezier(.2,1.2,.4,1) both}
.day li i{flex:none;width:18px;height:18px;border-radius:6px;background:hsl(calc(222 + var(--c)*58) 80% 55%)}

.sway{position:absolute;left:640px;top:414px;width:0;height:0;transform-style:preserve-3d;animation:sway calc(var(--s)*1s + 1s) ease-in-out both}
@keyframes sway{from{transform:rotateY(-20deg) translateZ(-60px)}to{transform:rotateY(15deg) translateZ(110px)}}
.crowd-phone{position:absolute;transform-style:preserve-3d;animation:crowd 1.2s cubic-bezier(.14,.85,.2,1.03) both}
@keyframes crowd{from{opacity:0;transform:translate3d(0,700px,-900px) rotateX(50deg)}to{opacity:1;transform:var(--to)}}
.crowd-phone .panel{inset:auto;left:-124px;top:-268px;width:248px;height:536px;border-radius:32px;border:7px solid #0b0f1a;box-shadow:0 0 0 2px rgb(255 255 255/.35),0 40px 80px -10px rgb(2 6 23/.8),0 0 90px rgb(110 150 255/.55);animation:bob 4.4s ease-in-out infinite alternate}
.crowd-phone u{position:absolute;left:50%;top:47%;width:80px;height:80px;margin:-40px;border-radius:50%;border:6px solid var(--lime);animation:tap .8s ease-out both}

.hello{position:absolute;translate:-50% -50%;white-space:nowrap;font-weight:800;animation:hello 1.1s cubic-bezier(.12,.85,.2,1.04) both}
@keyframes hello{from{opacity:0;transform:scale(.02) rotate(-24deg)}to{opacity:1;transform:none}}
.hello span{display:block;color:hsl(calc(200 + var(--h)) 95% 84%);text-shadow:0 0 50px hsl(calc(200 + var(--h)) 95% 65%/.85),0 8px 30px rgb(2 6 23/.6);animation:bob 4s ease-in-out infinite alternate}

.confetti{position:absolute;left:50%;top:70%}
.confetti i{position:absolute;width:13px;height:20px;border-radius:3px;background:hsl(var(--h) 90% 64%);animation:confetti 2.7s linear both}
@keyframes confetti{from{opacity:0;transform:none;animation-timing-function:cubic-bezier(.1,.7,.4,1)}4%{opacity:1}
  38%{opacity:1;transform:translate(calc(var(--dx)*.75),var(--up)) rotate(var(--spin));animation-timing-function:cubic-bezier(.5,0,.9,.7)}
  90%{opacity:1}to{opacity:0;transform:translate(var(--dx),460px) rotate(calc(var(--spin)*2.4))}}
.cta{margin-top:30px;padding:17px 40px;border-radius:999px;font-weight:800;font-size:29px;color:#10240a;background:linear-gradient(96deg,#dff7a8,#a3e635);box-shadow:0 0 0 7px rgb(163 230 53/.2),0 18px 60px rgb(163 230 53/.5);animation:cta .8s cubic-bezier(.2,1.6,.4,1) 1.25s both,pulse 1.5s ease-in-out 2.1s infinite alternate}
@keyframes cta{from{opacity:0;transform:scale(.5)}to{opacity:1;transform:none}}
@keyframes pulse{from{scale:1}to{scale:1.05}}
.address{margin-top:20px;font-size:27px;font-weight:700;animation:soft .8s ease 1.7s both}
`;
