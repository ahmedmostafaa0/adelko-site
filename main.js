document.getElementById('y').textContent=new Date().getFullYear();
document.getElementById('f').addEventListener('submit',function(e){
  e.preventDefault();
  var t='السلام عليكم، أنا '+n.value+'. بدور على: '+p.value+(m.value?('\n'+m.value):'');
  window.open('https://wa.me/201040277277?text='+encodeURIComponent(t),'_blank');
});

/* Products are loaded from products.json (edit that file to change items). */
fetch('products.json').then(function(r){return r.json()}).then(function(d){
  var cats=d.categories,tabs=document.getElementById('tabs'),grid=document.getElementById('pgrid');
  var sample=cats.some(function(c){return c.items.some(function(i){return i.sample})});
  document.getElementById('demoNote').hidden=!sample;
  function fmt(n){return n.toLocaleString('en-US')}
  function show(id){
    var c=cats.filter(function(x){return x.id===id})[0];
    [].forEach.call(tabs.children,function(b){b.classList.toggle('on',b.dataset.id===id)});
    grid.innerHTML='';
    c.items.forEach(function(i){
      var a=document.createElement('article');a.className='prod';
      var img=document.createElement('img');img.src=i.image;img.alt=i.name;img.loading='lazy';
      var h=document.createElement('h3');h.textContent=i.name;
      var p=document.createElement('div');p.className='price';p.textContent=i.price?('ج.م '+fmt(i.price)):'اسأل عن السعر';
      var l=document.createElement('a');l.className='btn btn-wa small';l.target='_blank';l.rel='noopener';l.textContent='اسأل على واتساب';
      l.href='https://wa.me/201040277277?text='+encodeURIComponent('السلام عليكم، عايز أسأل عن: '+i.name);
      a.appendChild(img);a.appendChild(h);a.appendChild(p);a.appendChild(l);grid.appendChild(a);
    });
  }
  cats.forEach(function(c){var b=document.createElement('button');b.type='button';b.textContent=c.name;b.dataset.id=c.id;b.onclick=function(){show(c.id)};tabs.appendChild(b)});
  show(cats[0].id);
});
