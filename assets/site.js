(function(){
  var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var header=document.querySelector('.site-header');
  // sombra no cabeçalho ao rolar
  function onScroll(){header&&header.classList.toggle('scrolled',window.scrollY>8)}
  onScroll();window.addEventListener('scroll',onScroll,{passive:true});
  // fecha o menu ao escolher um link
  var t=document.getElementById('menu');
  document.querySelectorAll('.nav a').forEach(function(a){a.addEventListener('click',function(){if(t)t.checked=false})});
  // animação de entrada ao rolar
  var sel=['.hero .text > *','.hero .media','.page-head > *','.card-link','.insta-head','.vtile','.act','.members li','details.module','.facts','.prose > *','.two-col .side','.stack > *','.rows > div','.figure'];
  var els=[];
  sel.forEach(function(s){document.querySelectorAll(s).forEach(function(el){if(els.indexOf(el)<0)els.push(el)})});
  if(reduce||!('IntersectionObserver' in window)){return}
  els.forEach(function(el){
    var sib=Array.prototype.indexOf.call(el.parentNode.children,el);
    el.classList.add('reveal');
    el.style.transitionDelay=Math.min(sib,6)*70+'ms';
  });
  var io=new IntersectionObserver(function(entries){
    entries.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}});
  },{rootMargin:'0px 0px -8% 0px',threshold:.08});
  els.forEach(function(el){io.observe(el)});
})();
