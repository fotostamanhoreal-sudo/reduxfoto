const fileInput=document.querySelector('#fileInput'), previewGrid=document.querySelector('#previewGrid'),
summary=document.querySelector('#fileSummary'), processButton=document.querySelector('#processButton'),
statusEl=document.querySelector('#status'), results=document.querySelector('#results'),
qualityInput=document.querySelector('#qualityInput'), qualityValue=document.querySelector('#qualityValue');
let files=[], outputUrls=[];
qualityInput.addEventListener('input',()=>qualityValue.value=qualityInput.value+'%');
function cleanOutputs(){outputUrls.forEach(URL.revokeObjectURL);outputUrls=[];results.replaceChildren();}
fileInput.addEventListener('change',()=>{
  cleanOutputs(); files=Array.from(fileInput.files||[]); previewGrid.replaceChildren();
  summary.textContent=files.length?`${files.length} imagem(ns) selecionada(s)`:'Nenhuma imagem selecionada';
  for(const file of files){
    const card=document.createElement('div');card.className='preview-card';
    const img=document.createElement('img');img.alt='Prévia de '+file.name;img.src=URL.createObjectURL(file);
    const name=document.createElement('p');name.textContent=file.name;card.append(img,name);previewGrid.append(card);
  }
  processButton.disabled=!files.length;statusEl.textContent='';
});
function loadImage(file){return new Promise((resolve,reject)=>{const url=URL.createObjectURL(file),img=new Image();img.onload=()=>{URL.revokeObjectURL(url);resolve(img)};img.onerror=()=>{URL.revokeObjectURL(url);reject(new Error('Não foi possível abrir '+file.name))};img.src=url;});}
function canvasBlob(canvas,type,quality){return new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('Falha ao gerar imagem.')),type,quality));}
function safeName(name,ext){return name.replace(/\.[^.]+$/,'').replace(/[^\p{L}\p{N}_-]+/gu,'_')+'_reduxfoto.'+ext;}
processButton.addEventListener('click',async()=>{
  if(!files.length)return;
  processButton.disabled=true;cleanOutputs();statusEl.textContent='Processando localmente…';
  const targetW=parseInt(document.querySelector('#widthInput').value,10),targetH=parseInt(document.querySelector('#heightInput').value,10),
        keep=document.querySelector('#ratioInput').checked,all=document.querySelector('#allInput').checked,
        type=document.querySelector('#formatInput').value,quality=Number(qualityInput.value)/100;
  try{
    for(let i=0;i<files.length;i++){
      const file=files[i],img=await loadImage(file);
      let w=targetW>0?targetW:img.naturalWidth,h=targetH>0?targetH:img.naturalHeight;
      if(keep){
        if(targetW>0&&targetH>0){const scale=Math.min(targetW/img.naturalWidth,targetH/img.naturalHeight);w=Math.max(1,Math.round(img.naturalWidth*scale));h=Math.max(1,Math.round(img.naturalHeight*scale));}
        else if(targetW>0){h=Math.max(1,Math.round(img.naturalHeight*targetW/img.naturalWidth));}
        else if(targetH>0){w=Math.max(1,Math.round(img.naturalWidth*targetH/img.naturalHeight));}
      }
      if(!all&&i>0){w=img.naturalWidth;h=img.naturalHeight;}
      w=Math.max(1,Math.min(12000,w));h=Math.max(1,Math.min(12000,h));
      const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
      const ctx=canvas.getContext('2d',{alpha:type==='image/png'});if(type==='image/jpeg'){ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);}
      ctx.drawImage(img,0,0,w,h);const blob=await canvasBlob(canvas,type,quality);
      const url=URL.createObjectURL(blob);outputUrls.push(url);const ext=type==='image/png'?'png':'jpg';
      const row=document.createElement('div');row.className='result-row';
      const label=document.createElement('span');label.textContent=`${safeName(file.name,ext)} · ${w}×${h} · ${(blob.size/1024).toFixed(0)} KB`;
      const link=document.createElement('a');link.href=url;link.download=safeName(file.name,ext);link.textContent='Salvar';
      row.append(label,link);results.append(row);
    }
    statusEl.textContent='Concluído. Toque em “Salvar” para cada arquivo; no iPhone, use Compartilhar no visualizador de arquivo para enviar a outros apps.';
  }catch(err){statusEl.textContent=err.message||'Ocorreu um erro.';}
  finally{processButton.disabled=false;}
});
