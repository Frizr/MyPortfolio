// Run with Playwright on NODE_PATH. Use only the public, curated profile.
const {chromium}=require('playwright')
const fs=require('node:fs')
const assert=require('node:assert/strict')

async function build(){
  const browser=await chromium.launch({channel:'msedge'})
  try{
    const page=await browser.newPage({deviceScaleFactor:2})
    const source=fs.readFileSync(`${__dirname}/index.html`,'utf8')
    fs.mkdirSync(`${__dirname}/cv`,{recursive:true})
    for(const lang of ['en','id']){
      await page.setContent(source.slice(source.indexOf('<article'),source.indexOf('</article>')+10))
      await page.evaluate(lang=>{
        document.documentElement.lang=lang
        document.title='Afrizal Rizky Setyawan | Full-Stack Developer'
        const $=sel=>document.querySelector(sel)
        if(lang==='id')document.querySelectorAll('[data-id]').forEach(el=>el.textContent=el.dataset.id)
        const first=document.createElement('main'),second=document.createElement('main')
        const name=document.createElement('h1')
        name.textContent='Afrizal Rizky Setyawan'
        const contact=document.createElement('div')
        contact.append('Gresik, Indonesia · ')
        for(const a of document.querySelectorAll('#contact > a')){
          a.textContent=a.href.replace(/^(mailto:|https:\/\/www\.|https:\/\/)/,'')
          contact.append(a,' ')
        }
        first.append(name,$('.intro small'),contact,$('.intro p'),$('#experience'))
        second.append($('#work'),$('#study'))
        document.body.replaceChildren(first,second)
        document.querySelectorAll('[hidden]').forEach(el=>el.hidden=false)
        document.querySelectorAll('img').forEach(el=>el.remove())
        document.querySelectorAll('.project a').forEach(a=>a.textContent=a.href.replace('https://',''))
      },lang)
      await page.addStyleTag({content:`
        @page{size:A4;margin:0}
        body{margin:0;font:11pt/1.42 Arial;color:#17202a}
        main{box-sizing:border-box;width:210mm;height:297mm;padding:15mm 17mm}
        h1,h2,h3,p,dl{margin:0 0 6pt}
        h1{font-size:25pt;letter-spacing:-1pt}
        h2{font-size:16pt} h3{font-size:12pt;margin-top:7pt}
        section{border-top:1px solid;margin-top:12pt;padding-top:9pt}
        small{display:block;font-size:10pt;font-weight:bold;text-transform:uppercase;letter-spacing:1pt}
        a{color:inherit;font-size:10pt;margin-right:6pt}
        main>div{margin:6pt 0 12pt}
        dt{font-weight:bold} dd{margin:0 0 4pt}
        .project{margin-bottom:9pt;font-size:10.5pt}
        .project h3{margin:0 0 2pt}
        .project p{margin-bottom:1pt}
      `})
      const sheets=page.locator('main')
      assert.ok(await sheets.evaluateAll(ms=>ms.length===2 && ms.every(m=>m.lastElementChild.getBoundingClientRect().bottom<m.getBoundingClientRect().bottom-25)),`${lang} overflow`)
      await page.pdf({path:`${__dirname}/cv/Afrizal-Rizky-Setyawan-${lang}-ats.pdf`,preferCSSPageSize:true,printBackground:true,tagged:true})
      for(let n=1;n<=2;n++)await sheets.nth(n-1).screenshot({path:`${__dirname}/cv/${lang}-${n}.jpg`,quality:90})
    }
  }finally{await browser.close()}
}
build()
