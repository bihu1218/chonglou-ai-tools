'use strict';
const publicPreviewBaseBind=bind;
bind=function(){publicPreviewBaseBind();document.querySelector('#rep-phone')?.addEventListener('click',()=>{repDialog('<h3>分享体验</h3><p>把当前网址发给朋友，即可打开体验。</p><input id="public-preview-url" readonly aria-label="分享网址"><button class="red-button" id="public-preview-copy">复制网址</button><p class="reference-note">当前为交互演示，输入和作品保存在当前设备，生成平台后续接入。</p>');document.querySelector('#public-preview-url').value=location.origin+location.pathname;document.querySelector('#public-preview-copy').onclick=async()=>{const f=document.querySelector('#public-preview-url');try{await navigator.clipboard.writeText(f.value);toast('网址已复制')}catch{f.select();toast('请长按网址复制')}}})};
const publicPreviewRender=render;
render=function(){publicPreviewRender();if(page==='home'){document.querySelector('.legion-brand').insertAdjacentHTML('afterend','<p class="public-demo-label">交互演示 · 资料仅保存在当前设备</p>')}};
render();