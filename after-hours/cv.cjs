// Same layout and facts as the owner's own CV, limited to what is
// public: no phone number, no private projects.
const {chromium}=require('playwright-core')
const fs=require('node:fs')
const assert=require('node:assert/strict')

const repo=name=>`https://github.com/Frizr/${name}`
const links={
  'One Day, Together':'https://one-day-together.vercel.app/',
  MyTabungan:repo('MyTabungan'),
  'SMADHANI LMS':repo('smadhani-lms'),
  'Kasir Kilat':repo('KasirKilat'),
  'Boss Laundry':repo('Boss_Laundry'),
  DRY:repo('DRY'),
}
const cv={
  en:{
    role:'Full-Stack Developer | PHP / Laravel | Web & API Development',
    place:'Gresik, East Java, Indonesia',
    summary:['Professional summary','Information Technology undergraduate at Telkom University Surabaya (GPA 3.62/4.00) and Full-Stack Developer Intern at DBKlik. Contribute to four products using PHP/Laravel, JavaScript, MySQL, REST APIs, Tailwind CSS, and Git. Experienced in web development, API authentication, automated testing, AWS EC2 deployment, and web quality evaluation at RWS.'],
    skills:['Technical skills',[
      ['Web & backend','PHP, Laravel, Blade, JavaScript, HTML, CSS, Tailwind CSS, REST API, Go/Gin'],
      ['Databases & cloud','SQL, MySQL, Firebase (Auth, Firestore, Realtime Database), AWS EC2'],
      ['Mobile development','Flutter, Dart, BLoC, GoRouter, Riverpod'],
      ['Tools & practices','Git, GitHub, Composer, Vite, VS Code, Figma, VirtualBox, debugging, code review, automated testing, documentation'],
      ['Basic familiarity','React, TypeScript, PostgreSQL'],
      ['AI evaluation','Page Quality Rating, Content Evaluation, Source Verification, YMYL Assessment, English Rating Justification'],
    ]],
    work:['Work experience',[
      ['DBKlik Surabaya | Full-Stack Developer Intern','Jul 27, 2026 – Present | Expected completion: Jan 26, 2027',[
        'Contribute to 4 web and mobile products: HRIS Web, HRIS App, SPARK Web, and SPARK App.',
        'Develop Laravel/PHP workflows for leave, permissions, scheduling, deferrals, and catering reports in HRIS, including database validation and authorization.',
        'Integrate REST APIs and Firebase in Flutter for attendance, dealer visits, task permissions, and notifications.',
        'Integrate SPARK Daily Report with HRIS, simplify task forms, and implement API login with Laravel Sanctum.',
        'Debug web and mobile issues, write feature and regression tests, and support application builds, code review, and GitHub pull requests.',
      ]],
      ['RWS | AI Trainer / Search Quality Evaluator (Indonesian)','Dec 2026 – Present | Freelance, Remote',[
        'Evaluate web page quality against rating guidelines and available evidence (Page Quality Rating).',
        'Assess content relevance, credibility, source reputation, and information reliability (Source Verification).',
        'Assess risks in YMYL (Your Money or Your Life) content according to evaluation guidelines.',
        'Write evidence-based rating justifications in English to explain evaluation decisions.',
      ]],
    ]],
    projects:['Selected projects',[
      ['DBKlik HRIS Web & App','','Develop Laravel and Flutter HRIS modules for attendance, leave, scheduling, project management and visits; integrate REST APIs, Firebase and automated tests.'],
      ['SPARK Web & App','','Develop Laravel project management features and Flutter frontend for tasks, subtasks, scheduling, meetings, notifications and chat; mobile app remains in development.'],
      ['One Day, Together','TypeScript','Built a pixel-art browser game in English and Thai, with keyboard and touch controls and local saves.'],
      ['SMADHANI LMS','PHP, Moodle','Campus team project: a learning platform for SMA Dharma Wanita Surabaya. Own the repository, set up the project and documentation, and merge team work.'],
      ['Kasir Kilat','Flutter, Firestore','Campus team project: a point-of-sale app. Built sign-in with roles and the checkout that updates stock as each sale is saved.'],
      ['Boss Laundry','PHP, MySQL, JavaScript','Built a web-based POS for orders, payments, services and reporting, with user authentication and transaction workflows.'],
      ['MyTabungan','Flutter, Firebase','Built savings goals, deposits, withdrawals, simulations and progress reporting with biometric authentication.'],
      ['DRY','ESP32, Flutter, Firebase','Designed a real-time mini dryer IoT monitoring and control prototype using a DHT11 sensor, relays and buzzer.'],
    ]],
    study:['Education',"Telkom University Surabaya | Bachelor's in Information Technology (in progress)",'Sep 2023 – Present | GPA: 3.62/4.00',
      'Relevant coursework: Web Programming, Databases, Software Engineering, OOP, Mobile Applications, IoT.',
      'Thesis proposal: MyJalan, comparing YOLO11n, YOLO11s and RF-DETR Nano for road damage detection.'],
    languages:['Languages','Indonesian: Native | English: Intermediate (B1) | EPrT: 477 (valid until Aug 11, 2028)'],
  },
  id:{
    role:'Full-Stack Developer | PHP / Laravel | Pengembangan Web & API',
    place:'Gresik, Jawa Timur, Indonesia',
    summary:['Ringkasan profesional','Mahasiswa S1 Teknologi Informasi Telkom University Surabaya (IPK 3,62/4,00) dan Full-Stack Developer Intern di DBKlik. Berkontribusi pada 4 produk dengan Laravel/PHP, JavaScript, MySQL, REST API, Tailwind CSS, dan Git. Berpengalaman dalam pengembangan web, autentikasi API, pengujian otomatis, deployment AWS EC2, dan evaluasi kualitas web di RWS.'],
    skills:['Keahlian teknis',[
      ['Web & backend','PHP, Laravel, Blade, JavaScript, HTML, CSS, Tailwind CSS, REST API, Go/Gin'],
      ['Basis data & cloud','SQL, MySQL, Firebase (Auth, Firestore, Realtime Database), AWS EC2'],
      ['Mobile development','Flutter, Dart, BLoC, GoRouter, Riverpod'],
      ['Tools & praktik','Git, GitHub, Composer, Vite, VS Code, Figma, VirtualBox, debugging, code review, pengujian otomatis, dokumentasi'],
      ['Pemahaman dasar','React, TypeScript, PostgreSQL'],
      ['Evaluasi AI','Page Quality Rating, Content Evaluation, Source Verification, YMYL Assessment, English Rating Justification'],
    ]],
    work:['Pengalaman kerja',[
      ['DBKlik Surabaya | Full-Stack Developer Intern','27 Juli 2026 – Sekarang | Perkiraan selesai: 26 Januari 2027',[
        'Berkontribusi pada 4 produk web dan mobile: HRIS Web, HRIS App, SPARK Web, dan SPARK App.',
        'Mengembangkan alur Laravel/PHP untuk cuti, perizinan, penjadwalan, penundaan, dan laporan katering pada HRIS, termasuk validasi basis data dan otorisasi.',
        'Mengintegrasikan REST API dan Firebase di Flutter untuk presensi, kunjungan dealer, izin tugas, dan notifikasi.',
        'Mengintegrasikan Daily Report SPARK dengan HRIS, menyederhanakan formulir tugas, dan mengimplementasikan login API menggunakan Laravel Sanctum.',
        'Menangani debugging web dan mobile, menulis pengujian fitur dan regresi, serta mendukung build aplikasi, code review, dan pull request GitHub.',
      ]],
      ['RWS | AI Trainer / Search Quality Evaluator (Indonesian)','Desember 2026 – Sekarang | Freelance, Remote',[
        'Menilai kualitas halaman web berdasarkan pedoman evaluasi dan bukti yang tersedia (Page Quality Rating).',
        'Memeriksa relevansi, kredibilitas konten, reputasi sumber, dan keandalan informasi (Source Verification).',
        'Menilai risiko konten YMYL (Your Money or Your Life) sesuai pedoman evaluasi.',
        'Menulis justifikasi rating dalam bahasa Inggris berdasarkan bukti dan hasil evaluasi.',
      ]],
    ]],
    projects:['Proyek pilihan',[
      ['DBKlik HRIS Web & App','','Mengembangkan modul HRIS berbasis Laravel dan Flutter untuk presensi, cuti, jadwal, manajemen proyek, dan kunjungan; integrasi REST API, Firebase, serta pengujian.'],
      ['SPARK Web & App','','Mengembangkan manajemen proyek Laravel dan frontend Flutter untuk tugas, subtugas, jadwal, rapat, notifikasi, dan chat; aplikasi mobile masih dalam pengembangan.'],
      ['One Day, Together','TypeScript','Membangun game pixel art di browser dalam bahasa Inggris dan Thai, dengan kontrol keyboard dan sentuhan serta penyimpanan lokal.'],
      ['SMADHANI LMS','PHP, Moodle','Proyek tim kampus: platform belajar untuk SMA Dharma Wanita Surabaya. Pemilik repositori, menyiapkan proyek dan dokumentasi, serta menggabungkan pekerjaan tim.'],
      ['Kasir Kilat','Flutter, Firestore','Proyek tim kampus: aplikasi kasir. Membuat login dengan peran pengguna dan transaksi yang langsung mengurangi stok.'],
      ['Boss Laundry','PHP, MySQL, JavaScript','Membangun sistem kasir web untuk pesanan, pembayaran, layanan, dan laporan, dengan autentikasi pengguna dan alur transaksi.'],
      ['MyTabungan','Flutter, Firebase','Membangun target tabungan, setoran, penarikan, simulasi, dan laporan progres dengan autentikasi biometrik.'],
      ['DRY','ESP32, Flutter, Firebase','Merancang prototipe IoT pemantauan dan kendali pengering mini real-time menggunakan sensor DHT11, relai, dan buzzer.'],
    ]],
    study:['Pendidikan','Telkom University Surabaya | S1 Teknologi Informasi (sedang ditempuh)','September 2023 – Sekarang | IPK: 3,62/4,00',
      'Fokus studi: Pemrograman Web, Basis Data, Rekayasa Perangkat Lunak, PBO, Aplikasi Mobile, IoT.',
      'Proposal tugas akhir: MyJalan, perbandingan YOLO11n, YOLO11s dan RF-DETR Nano untuk deteksi kerusakan jalan.'],
    languages:['Bahasa','Indonesia: Bahasa ibu | Inggris: Menengah (B1) | EPrT: 477 (berlaku hingga 11 Agustus 2028)'],
  },
}
const safe=text=>text.replaceAll('&','&amp;')
const link=(url,text=url)=>`<a href="${url}">${safe(text)}</a>`
const section=([title],body)=>`<section><h2>${safe(title)}</h2>${body}</section>`
const sheet=c=>`<main>
  <header><h1>Afrizal Rizky Setyawan</h1><p><b>${safe(c.role)}</b></p>
  <p>${link('mailto:afrizalrizky000@gmail.com','afrizalrizky000@gmail.com')} | ${c.place}</p>
  <p>${link('https://www.linkedin.com/in/afrizal-rizky-setyawan/')}</p>
  <p>${link('https://github.com/Frizr')} | ${link('https://frizalrisk.vercel.app/')}</p></header>
  ${section(c.summary,`<p>${safe(c.summary[1])}</p>`)}
  ${section(c.skills,c.skills[1].map(([name,list])=>`<p><b>${safe(name)}:</b> ${list}</p>`).join(''))}
  ${section(c.work,c.work[1].map(([job,dates,points])=>`<h3>${safe(job)}</h3><p class="dates">${dates}</p><ul>${points.map(p=>`<li>${safe(p)}</li>`).join('')}</ul>`).join(''))}
  ${section(c.projects,c.projects[1].map(([name,stack,text])=>`<p><b>${links[name]?link(links[name],name):safe(name)}${stack&&` | ${stack}`}:</b> ${text}</p>`).join(''))}
  ${section(c.study,`<h3>${c.study[1]}</h3>${c.study.slice(2).map(line=>`<p>${line}</p>`).join('')}`)}
  ${section(c.languages,`<p>${c.languages[1]}</p>`)}
</main>`

async function build(){
  // The CV and the site must tell the same story.
  const site=fs.readFileSync(`${__dirname}/index.html`,'utf8')
  for(const fact of ['3.62/4.00','3,62/4,00','July 27, 2026','January 26, 2027','December 2026','EPrT 477','MyJalan','React, TypeScript, PostgreSQL',...Object.keys(links),...Object.values(links)])
    assert.ok(site.includes(fact),`The site no longer says "${fact}"`)
  const browser=await chromium.launch({channel:'msedge'})
  try{
    const page=await browser.newPage({deviceScaleFactor:2})
    fs.mkdirSync(`${__dirname}/cv`,{recursive:true})
    for(const lang of ['en','id']){
      const body=sheet(cv[lang])
      assert.doesNotMatch(body,/Mohammad|\+62|\b08\d{2}/)
      await page.setContent(`<!doctype html><html lang="${lang}"><title>Afrizal Rizky Setyawan | Full-Stack Developer</title><style>
        @page{size:A4;margin:0}
        *{margin:0;padding:0}
        body{font:9.5pt/1.18 Arial;color:#1f1f1f}
        main{box-sizing:border-box;width:210mm;height:297mm;padding:9mm 14mm}
        header{text-align:center;line-height:1.36}
        h1{font-size:19pt;line-height:1.25;text-transform:uppercase}
        h1,h2,a{color:#1f4e79}
        a{text-decoration:none}
        header b{font-size:10.5pt}
        h2{margin:4.6pt 0 2.4pt;padding-bottom:1.6pt;border-bottom:.75pt solid #8ea9c4;font-size:10.8pt;text-transform:uppercase}
        h3{margin-top:2pt;font-size:10pt}
        p{margin-bottom:1.5pt}
        .dates{font-size:8.8pt}
        ul{list-style:none}
        li{position:relative;margin-bottom:1.6pt;padding-left:10pt}
        li::before{content:'•';position:absolute;left:0}
      </style>${body}`)
      const spare=await page.locator('main').evaluate(m=>m.getBoundingClientRect().bottom-m.lastElementChild.getBoundingClientRect().bottom)
      assert.ok(spare>30,`${lang} does not fit on one page`)
      console.log(lang,'space left',Math.round(spare),'px')
      await page.pdf({path:`${__dirname}/cv/Afrizal-Rizky-Setyawan-${lang}-ats.pdf`,preferCSSPageSize:true,printBackground:true,tagged:true})
      await page.locator('main').screenshot({path:`${__dirname}/cv/${lang}-1.jpg`,quality:72})
    }
  }finally{await browser.close()}
}
build()
