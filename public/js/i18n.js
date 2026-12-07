// All UI text in one dictionary: Bahasa Malaysia (bm) and English (en).
// In HTML, mark text with data-i18n="key" (text), data-i18n-aria="key" (aria-label)
// data-i18n-placeholder="key" or data-i18n-alt="key" (image alt text). JavaScript uses t("key").
// The chosen language is saved in localStorage, so it survives a reload.

const STRINGS = {
  // ---- Shared: header, navigation, footer ----
  "brand": { bm: "CikguKamek STEM", en: "CikguKamek STEM" },
  "skip": { bm: "Langkau ke kandungan", en: "Skip to content" },
  "lang.label": { bm: "Bahasa", en: "Language" },
  "nav.label": { bm: "Navigasi utama", en: "Main navigation" },
  "nav.home": { bm: "Utama", en: "Home" },
  "nav.labs": { bm: "Makmal", en: "Labs" },
  "nav.library": { bm: "Pustaka", en: "Library" },
  "nav.telegram": { bm: "Telegram", en: "Telegram" },
  "footer": {
    bm: "CikguKamek STEM · Untuk pelajar universiti di luar bandar · BM dan English",
    en: "CikguKamek STEM · For rural university students · BM and English",
  },
  "soon": { bm: "Akan datang", en: "Coming soon" },
  "offline": {
    bm: "Anda di luar talian. Halaman yang pernah dibuka masih boleh digunakan.",
    en: "You are offline. Pages you have opened before still work.",
  },

  // ---- Home ----
  "home.title": {
    bm: "Platform Pembelajaran untuk Pelajar Luar Bandar: CikguKamek STEM",
    en: "Learning Platform for Rural Students: CikguKamek STEM",
  },
  "home.doc_title": { bm: "CikguKamek STEM: Utama", en: "CikguKamek STEM: Home" },
  "home.eyebrow": { bm: "Untuk pelajar universiti", en: "For university students" },
  "home.lead": {
    bm: "Belajar sains, kejuruteraan dan pengkomputeran dengan membuat sendiri, terus dari telefon anda.",
    en: "Learn science, engineering and computing by doing it yourself, right from your phone.",
  },
  "about.title": { bm: "Tentang platform ini", en: "About this platform" },
  "about.who": {
    bm: "Untuk pelajar universiti di kawasan luar bandar yang belajar STEM: kejuruteraan, sains komputer, fizik dan matematik.",
    en: "For university students in rural areas studying STEM: engineering, computer science, physics and maths.",
  },
  "about.problem": {
    bm: "Masalahnya: kebanyakan bahan hanya dalam English, memerlukan internet laju, dan mahal.",
    en: "The problem: most resources are English-only, need fast internet, and cost a lot.",
  },
  "about.help": {
    bm: "Cara kami membantu: BM dan English, berjalan di telefon, jimat data, dan boleh digunakan tanpa internet selepas dibuka sekali.",
    en: "How this helps: BM and English, runs on your phone, light on data, and works offline after the first visit.",
  },
  "cards.title": { bm: "Mula di sini", en: "Start here" },
  "card.labs": { bm: "Makmal Interaktif", en: "Interactive Labs" },
  "card.labs_desc": { bm: "Bandul fizik dan AI pengecaman imej.", en: "A physics pendulum and image-recognition AI." },
  "card.library": { bm: "Pustaka", en: "Library" },
  "card.library_desc": { bm: "Buku dan nota yang dikongsi pelajar.", en: "Books and notes shared by students." },
  "card.telegram": { bm: "Panduan Telegram", en: "Telegram Guide" },
  "card.telegram_desc": { bm: "Tanya Cikgu dengan teks, suara atau gambar.", en: "Ask Cikgu by text, voice or photo." },
  "how.title": { bm: "Cara ia berfungsi", en: "How it works" },
  "how.1": { bm: "Belajar dengan membuat", en: "Learn by doing" },
  "how.2": { bm: "Simpan nota anda", en: "Keep your notes" },
  "how.3": { bm: "Tanya Cikgu bila-bila masa", en: "Ask Cikgu anytime" },

  // ---- Placeholder pages ----
  "library.doc_title": { bm: "CikguKamek STEM: Pustaka", en: "CikguKamek STEM: Library" },
  "library.title": { bm: "Pustaka", en: "Library" },
  "library.soon": {
    bm: "Di sini pelajar akan mencipta buku subjek dan berkongsi nota serta fail PDF. Halaman ini sedang dibina.",
    en: "Here students will create subject books and share notes and PDF files. This page is being built.",
  },
  "telegram.doc_title": { bm: "CikguKamek STEM: Panduan Telegram", en: "CikguKamek STEM: Telegram Guide" },
  "telegram.title": { bm: "Panduan Telegram", en: "Telegram Guide" },

  // ---- Telegram guide ----
  "tg.eyebrow": { bm: "Tutor percuma di Telegram", en: "Free tutor on Telegram" },
  "tg.lead": {
    bm: "Tanya Cikgu apa-apa soalan STEM dengan teks, nota suara atau gambar. Jawapan dalam BM atau English, langkah demi langkah.",
    en: "Ask Cikgu any STEM question by text, voice note or photo. Answers in BM or English, step by step.",
  },
  "tg.open": { bm: "Buka di Telegram", en: "Open in Telegram" },
  "tg.qr_alt": { bm: "Kod QR untuk t.me/CikguSTEM_bot", en: "QR code for t.me/CikguSTEM_bot" },
  "tg.qr_hint": { bm: "Guna komputer? Imbas kod ini dengan kamera telefon anda.", en: "On a computer? Scan this with your phone camera." },
  "tg.why_title": { bm: "Kenapa Telegram?", en: "Why Telegram?" },
  "tg.why_data": { bm: "Guna sangat sedikit data: satu jawapan teks hanya beberapa kilobait.", en: "Uses very little data: a text answer is a few kilobytes." },
  "tg.why_phone": { bm: "Berfungsi pada telefon murah dan lama, malah dengan 3G yang perlahan.", en: "Works on cheap and older phones, even on slow 3G." },
  "tg.why_install": {
    bm: "Tiada apa-apa baharu untuk dipasang jika anda sudah ada Telegram. Tiada akaun perlu dicipta.",
    en: "Nothing new to install if you already have Telegram. No account to create.",
  },
  "tg.steps_title": { bm: "5 langkah untuk bermula", en: "5 steps to start" },
  "tg.s1_title": { bm: "Buka Telegram", en: "Open Telegram" },
  "tg.s1": {
    bm: "Pasang secara percuma dari Play Store atau App Store, atau buka jika anda sudah memilikinya.",
    en: "Install it free from the Play Store or App Store, or open it if you already have it.",
  },
  "tg.s2_title": { bm: "Cari bot", en: "Search for the bot" },
  "tg.s2": {
    bm: "Tekan ikon carian dan taip CikguSTEM_bot. Pilih \"Cikgu STEM\". Atau tekan sahaja butang di atas.",
    en: "Tap the search icon and type CikguSTEM_bot. Choose \"Cikgu STEM\". Or just tap the button above.",
  },
  "tg.s3_title": { bm: "Tekan Start", en: "Tap Start" },
  "tg.s3": {
    bm: "Tekan butang START di bawah. Cikgu akan menyapa dalam BM dan English.",
    en: "Tap the START button at the bottom. Cikgu says hello in BM and English.",
  },
  "tg.s4_title": { bm: "Pilih BM atau English", en: "Choose BM or English" },
  "tg.s4": {
    bm: "Tekan Bahasa Malaysia atau English. \"Auto\" menjawab dalam bahasa yang anda tulis. Tukar kemudian dengan /language.",
    en: "Tap Bahasa Malaysia or English. \"Auto\" answers in the language you write in. Change it later with /language.",
  },
  "tg.s5_title": { bm: "Tanya soalan anda", en: "Ask your question" },
  "tg.s5": {
    bm: "Taip soalan, tekan lama mikrofon untuk hantar nota suara (sehingga 2 minit), atau tekan klip kertas untuk hantar gambar soalan.",
    en: "Type it, hold the microphone to send a voice note (up to 2 minutes), or tap the paperclip to send a photo of the question.",
  },
  "tg.m_choose": { bm: "Pilih bahasa:", en: "Choose your language:" },
  "tg.m_q": { bm: "Apa itu hukum Ohm?", en: "What is Ohm's law?" },
  "tg.sample_title": { bm: "Contoh perbualan", en: "Example conversation" },
  "tg.sample_note": { bm: "Soalan dalam BM, dan jawapan ringkas Cikgu:", en: "A question in BM, and Cikgu's short answer:" },
  "tg.cmd_title": { bm: "Arahan", en: "Commands" },
  "tg.cmd_note": {
    bm: "Taip arahan ini dalam chat, atau tekan butang menu di sebelah kotak mesej.",
    en: "Type these in the chat, or tap the menu button next to the message box.",
  },
  "tg.cmd_col": { bm: "Arahan", en: "Command" },
  "tg.what_col": { bm: "Fungsinya", en: "What it does" },
  "tg.c_start": { bm: "Mula semula: mesej alu-aluan dan pilihan bahasa.", en: "Start again: welcome message and language choice." },
  "tg.c_lite": {
    bm: "Mod lite hidup atau tutup: jawapan lebih pendek tanpa butang tambahan, untuk jimat data.",
    en: "Lite mode on or off: shorter answers and no extra buttons, to save data.",
  },
  "tg.c_progress": {
    bm: "Topik yang pernah anda tanya, skor kuiz terakhir dan apa yang perlu diulang kaji.",
    en: "Topics you have asked about, your last quiz score and what to revise next.",
  },
  "tg.c_quiz": { bm: "Kuiz 3 soalan tentang topik terakhir anda.", en: "A 3-question quiz on your latest topic." },
  "tg.c_language": { bm: "Tukar bahasa jawapan.", en: "Change the answer language." },
  "tg.c_help": { bm: "Senarai semua arahan.", en: "List all commands." },

  // ---- Labs page ----
  "labs.doc_title": { bm: "CikguKamek STEM: Makmal", en: "CikguKamek STEM: Labs" },
  "labs.title": { bm: "Makmal Interaktif", en: "Interactive Labs" },
  "labs.tabs": { bm: "Jenis makmal", en: "Lab type" },
  "labs.tab_physics": { bm: "Fizik", en: "Physics" },
  "labs.tab_ai": { bm: "Komputer/AI", en: "Computer/AI" },
  "ai.title": { bm: "Bagaimana mesin belajar mengecam imej", en: "How a machine learns to recognise images" },
  "ai.intro": {
    bm: "Ajar komputer membezakan 2 atau 3 objek menggunakan kamera atau gambar anda. Kemudian uji ia.",
    en: "Teach the computer to tell 2 or 3 objects apart, using your camera or photos. Then test it.",
  },
  "ai.privacy": {
    bm: "Semuanya berjalan di telefon anda. Tiada gambar dimuat naik atau disimpan di mana-mana.",
    en: "Everything runs on your phone. No photo is uploaded or saved anywhere.",
  },
  "ai.load_title": { bm: "Muat turun model AI dahulu", en: "Download the AI model first" },
  "ai.load_body": {
    bm: "Makmal ini perlukan model AI kecil (MobileNet) dan TensorFlow.js: kira-kira 2.2 MB, dimuat turun sekali sahaja. Selepas itu makmal berfungsi tanpa internet.",
    en: "This lab needs a small AI model (MobileNet) and TensorFlow.js: about 2.2 MB, downloaded once. After that the lab works offline.",
  },
  "ai.load_btn": { bm: "Muat turun (2.2 MB) dan mula", en: "Download (2.2 MB) and start" },
  "ai.loading_libs": { bm: "Memuat turun TensorFlow.js ({i}/{n})…", en: "Downloading TensorFlow.js ({i}/{n})…" },
  "ai.loading_model": { bm: "Memuat turun model MobileNet (1.9 MB)…", en: "Downloading the MobileNet model (1.9 MB)…" },
  "ai.load_error": {
    bm: "Muat turun gagal. Semak sambungan anda dan cuba lagi.",
    en: "The download failed. Check your connection and try again.",
  },
  "ai.load_offline": {
    bm: "Anda di luar talian. Sambung ke internet sekali untuk memuat turun model.",
    en: "You are offline. Connect to the internet once to download the model.",
  },
  "ai.video_label": { bm: "Paparan kamera", en: "Camera preview" },
  "ai.cam_start": { bm: "Hidupkan kamera", en: "Turn on camera" },
  "ai.cam_stop": { bm: "Matikan kamera", en: "Turn off camera" },
  "ai.cam_off": {
    bm: "Kamera dimatikan. Anda juga boleh guna gambar dari galeri.",
    en: "Camera is off. You can also use photos from your gallery.",
  },
  "ai.cam_starting": { bm: "Menghidupkan kamera…", en: "Starting the camera…" },
  "ai.cam_denied": {
    bm: "Kebenaran kamera ditolak. Benarkan kamera dalam tetapan pelayar, atau guna gambar dari galeri.",
    en: "Camera permission was denied. Allow the camera in your browser settings, or use gallery photos.",
  },
  "ai.cam_none": {
    bm: "Tiada kamera ditemui pada peranti ini. Guna gambar dari galeri.",
    en: "No camera found on this device. Use photos from your gallery.",
  },
  "ai.s1_title": { bm: "1. Kelas dan contoh", en: "1. Classes and examples" },
  "ai.s1_hint": {
    bm: "Namakan setiap objek. Tekan lama \"Tahan untuk tambah\" untuk ambil banyak gambar dengan cepat, atau pilih gambar dari galeri.",
    en: "Name each object. Press and hold \"Hold to add\" to take many photos quickly, or pick photos from your gallery.",
  },
  "ai.class_default": { bm: "Kelas {n}", en: "Class {n}" },
  "ai.class_name": { bm: "Nama kelas {n}", en: "Class {n} name" },
  "ai.count": { bm: "{n}/{max} contoh", en: "{n}/{max} examples" },
  "ai.count_short": { bm: "{n} contoh", en: "{n} examples" },
  "ai.no_examples": { bm: "Belum ada contoh.", en: "No examples yet." },
  "ai.hold": { bm: "Tahan untuk tambah", en: "Hold to add" },
  "ai.gallery": { bm: "Galeri", en: "Gallery" },
  "ai.clear": { bm: "Kosongkan", en: "Clear" },
  "ai.remove": { bm: "Buang kelas", en: "Remove class" },
  "ai.add_class": { bm: "+ Tambah kelas", en: "+ Add a class" },
  "ai.s2_title": { bm: "2. Latih", en: "2. Train" },
  "ai.train": { bm: "Latih", en: "Train" },
  "ai.training": { bm: "Menyimpan ciri contoh {done}/{total}…", en: "Storing the features of example {done}/{total}…" },
  "ai.trained": {
    bm: "Siap! Model belajar daripada {total} contoh dalam {seconds} s. Sekarang uji ia.",
    en: "Done! The model learned from {total} examples in {seconds} s. Now test it.",
  },
  "ai.trained_few": {
    bm: "Siap ({total} contoh, {seconds} s). Tetapi {names} ada kurang daripada 10 contoh: jangkaan mungkin salah. Tambah lagi untuk hasil lebih baik.",
    en: "Done ({total} examples, {seconds} s). But {names} has fewer than 10 examples, so guesses may be wrong. Add more for better results.",
  },
  "ai.retrain": { bm: "Contoh berubah. Tekan Latih sekali lagi.", en: "Examples changed. Press Train again." },
  "ai.problem_need_two": {
    bm: "Tambah gambar kepada sekurang-kurangnya 2 kelas dahulu.",
    en: "Add photos to at least 2 classes first.",
  },
  "ai.problem_empty": {
    bm: "Satu kelas tiada gambar. Tambah gambar atau buang kelas itu.",
    en: "One class has no photos. Add some, or remove that class.",
  },
  "ai.train_first": { bm: "Latih model dahulu (langkah 2).", en: "Train the model first (step 2)." },
  "ai.cam_needed": { bm: "Hidupkan kamera dahulu, atau uji dengan gambar.", en: "Turn on the camera first, or test a photo." },
  "ai.s3_title": { bm: "3. Uji", en: "3. Test" },
  "ai.test_live": { bm: "Uji dengan kamera", en: "Test with camera" },
  "ai.test_stop": { bm: "Henti ujian", en: "Stop test" },
  "ai.test_photo": { bm: "Uji gambar", en: "Test a photo" },
  "ai.bad_photo": { bm: "Gambar itu tidak dapat dibaca. Cuba gambar lain.", en: "That photo could not be read. Try another one." },
  "ai.result": { bm: "Jangkaan: {name} ({pct}% keyakinan)", en: "Prediction: {name} ({pct}% confident)" },
  "ai.how_title": { bm: "Apa yang berlaku?", en: "What is happening?" },
  "ai.e1_t": { bm: "Data", en: "Data" },
  "ai.e1": { bm: "Gambar contoh anda, setiap satu dengan label (nama kelas).", en: "Your example photos, each with a label (the class name)." },
  "ai.e2_t": { bm: "Ciri (features)", en: "Features" },
  "ai.e2": {
    bm: "MobileNet, rangkaian yang sudah dilatih dengan 1.2 juta gambar, menukar setiap gambar kepada 256 nombor yang menerangkan bentuk, tepi dan tekstur.",
    en: "MobileNet, a network already trained on 1.2 million images, turns each photo into 256 numbers that describe shapes, edges and textures.",
  },
  "ai.e3_t": { bm: "Latihan (training)", en: "Training" },
  "ai.e3": {
    bm: "Kita simpan nombor itu untuk setiap contoh. Model jenis ini dipanggil jiran terdekat-k (k-nearest neighbours, KNN).",
    en: "We store those numbers for every example. This kind of model is called k-nearest neighbours (KNN).",
  },
  "ai.e4_t": { bm: "Jangkaan (prediction)", en: "Prediction" },
  "ai.e4": {
    bm: "Untuk gambar baharu, kita cari 5 contoh yang paling serupa. Kelas dengan undi terbanyak menang; keyakinan ialah bahagian undinya.",
    en: "For a new photo, we find the 5 most similar examples. The class with the most votes wins; the confidence is its share of the votes.",
  },
  "ai.tip_varied": {
    bm: "Tip: contoh yang lebih pelbagai (sudut, cahaya dan latar berbeza) memberi jangkaan lebih baik.",
    en: "Tip: more varied examples (different angles, light and backgrounds) make better guesses.",
  },
  "ai.tip_few": {
    bm: "Dengan terlalu sedikit contoh, model mempelajari latar belakang dan bukan objek, lalu tersilap pada gambar baharu. Ini dipanggil overfitting (terlebih padan).",
    en: "With too few examples, the model learns the background instead of the object and guesses wrong on new photos. This is called overfitting.",
  },
  "ai.ctx_model": { bm: "Model", en: "Model" },
  "ai.ctx_trained": { bm: "Sudah dilatih", en: "Trained" },
  "ai.ctx_tested": { bm: "Diuji dengan", en: "Tested with" },
  "ai.ctx_prediction": { bm: "Jangkaan", en: "Prediction" },
  "ai.ctx_result": { bm: "Keyakinan", en: "Confidence" },
  "ai.src_camera": { bm: "kamera langsung", en: "live camera" },
  "ai.src_photo": { bm: "gambar", en: "a photo" },
  "ai.q_explain": { bm: "Terangkan keputusan saya", en: "Explain my result" },
  "ai.q_wrong": { bm: "Kenapa ia tersilap?", en: "Why did it guess wrong?" },
  "ai.q_better": { bm: "Bagaimana nak jadikan ia lebih tepat?", en: "How can I make it more accurate?" },

  // ---- Pendulum lab ----
  "pend.title": { bm: "Makmal Bandul", en: "Pendulum Lab" },
  "pend.intro": {
    bm: "Ubah panjang tali, jisim dan sudut, kemudian lihat bagaimana tempoh (period) berubah. Simulasi ini menyelesaikan persamaan gerakan sebenar, bukan sekadar gelombang sinus.",
    en: "Change the length, mass and angle, then watch how the period changes. This simulation solves the real equation of motion, not just a sine wave.",
  },
  "pend.canvas_label": { bm: "Animasi bandul berayun", en: "Animation of a swinging pendulum" },
  "pend.graph_label": { bm: "Graf sudut melawan masa", en: "Graph of angle against time" },
  "pend.graph_title": { bm: "Sudut melawan masa", en: "Angle vs time" },
  "pend.length": { bm: "Panjang tali (length) L", en: "Length L" },
  "pend.mass": { bm: "Jisim (mass) m", en: "Mass m" },
  "pend.angle": { bm: "Sudut mula (starting angle) θ₀", en: "Starting angle θ₀" },
  "pend.gravity": { bm: "Graviti (gravity) g", en: "Gravity g" },
  "pend.g_earth": { bm: "Bumi (9.81 m/s²)", en: "Earth (9.81 m/s²)" },
  "pend.g_moon": { bm: "Bulan (1.62 m/s²)", en: "Moon (1.62 m/s²)" },
  "pend.g_mars": { bm: "Marikh (3.71 m/s²)", en: "Mars (3.71 m/s²)" },
  "pend.g_custom": { bm: "Nilai sendiri", en: "Custom" },
  "pend.g_custom_label": { bm: "Graviti sendiri (m/s²)", en: "Custom gravity (m/s²)" },
  "pend.start": { bm: "Mula", en: "Start" },
  "pend.pause": { bm: "Jeda", en: "Pause" },
  "pend.reset": { bm: "Set semula", en: "Reset" },
  "pend.measured": { bm: "Tempoh diukur", en: "Measured period" },
  "pend.theory": { bm: "Teori 2π√(L/g)", en: "Theory 2π√(L/g)" },
  "pend.diff": { bm: "Beza", en: "Difference" },
  "pend.measuring": { bm: "mengukur…", en: "measuring…" },
  "pend.drift_small": {
    bm: "Pada sudut kecil, tempoh diukur hampir sama dengan teori.",
    en: "At small angles, the measured period almost matches the theory.",
  },
  "pend.drift_large": {
    bm: "Pada sudut besar, bandul lebih perlahan daripada formula sudut kecil, kerana sin θ lebih kecil daripada θ, jadi daya pemulih (restoring force) lebih lemah.",
    en: "At large angles, the pendulum is slower than the small-angle formula predicts, because sin θ is smaller than θ, so the restoring force is weaker.",
  },
  "pend.compare": {
    bm: "Sebelum: {before} s → sekarang: {after} s (nisbah {ratio})",
    en: "Before: {before} s → now: {after} s (ratio {ratio})",
  },
  "pend.try_title": { bm: "Cuba ini", en: "Try this" },
  "pend.try_length": {
    bm: "Gandakan panjang dari 0.5 m ke 1.0 m. Tempoh sepatutnya naik × √2 ≈ 1.41.",
    en: "Double the length from 0.5 m to 1.0 m. The period should grow × √2 ≈ 1.41.",
  },
  "pend.try_mass": {
    bm: "Tukar jisim. Tiada apa yang berubah: jisim tidak muncul dalam persamaan.",
    en: "Change the mass. Nothing changes: mass does not appear in the equation.",
  },
  "pend.try_moon": {
    bm: "Tukar ke graviti Bulan. Tempoh menjadi lebih panjang (kira-kira × 2.46).",
    en: "Switch to Moon gravity. The period gets longer (about × 2.46).",
  },
  "pend.try_go": { bm: "Cuba", en: "Try it" },
  "pend.how_title": { bm: "Fizik di sebalik simulasi", en: "The physics behind it" },
  "pend.how_body": {
    bm: "Persamaan: θ'' = −(g/L)·sin θ. Kami menyelesaikannya dengan kaedah RK4 dalam langkah masa kecil (1 ms). Tempoh diukur daripada masa antara dua lintasan sifar (zero-crossings) dalam arah yang sama.",
    en: "Equation: θ'' = −(g/L)·sin θ. We solve it with the RK4 method in small time steps (1 ms). The period is measured from the time between two zero-crossings in the same direction.",
  },
  "pend.running": { bm: "Sedang berayun", en: "Swinging" },
  "pend.not_measured": { bm: "belum diukur", en: "not measured yet" },
  "pend.before": { bm: "Tempoh sebelum perubahan terakhir", en: "Period before the last change" },
  "pend.yes": { bm: "ya", en: "yes" },
  "pend.no": { bm: "tidak", en: "no" },
  "pend.q_explain": { bm: "Terangkan keputusan saya", en: "Explain my result" },
  "pend.q_diff": { bm: "Kenapa ia berbeza daripada teori?", en: "Why does it differ from theory?" },
  "pend.q_double": { bm: "Apa jadi jika saya gandakan panjang?", en: "What if I double the length?" },

  // ---- Ask Cikgu panel (all labs) ----
  "ask.open": { bm: "Tanya Cikgu", en: "Ask Cikgu" },
  "ask.title": { bm: "Tanya Cikgu", en: "Ask Cikgu" },
  "ask.close": { bm: "Tutup", en: "Close" },
  "ask.sees": { bm: "Cikgu akan nampak nombor ini daripada makmal anda:", en: "Cikgu will see these numbers from your lab:" },
  "ask.label": { bm: "Atau tulis soalan anda sendiri", en: "Or write your own question" },
  "ask.placeholder": { bm: "Contoh: Kenapa jisim tidak penting?", en: "Example: Why doesn't mass matter?" },
  "ask.send": { bm: "Hantar", en: "Send" },
  "ask.thinking": { bm: "Cikgu sedang berfikir…", en: "Cikgu is thinking…" },
  "ask.disclaimer": {
    bm: "Jawapan AI boleh salah. Semak dengan nota atau pensyarah anda.",
    en: "AI answers can be wrong. Check with your notes or lecturer.",
  },
  "ask.error.offline": {
    bm: "Anda di luar talian. Tanya Cikgu perlukan internet; makmal masih berfungsi.",
    en: "You are offline. Ask Cikgu needs internet; the lab still works.",
  },
  "ask.error.timeout": {
    bm: "Cikgu ambil masa terlalu lama. Sila cuba lagi.",
    en: "Cikgu took too long to answer. Please try again.",
  },
  "ask.error.network": {
    bm: "Tidak dapat menghubungi pelayan. Semak sambungan anda dan cuba lagi.",
    en: "Could not reach the server. Check your connection and try again.",
  },
  "ask.error.rate_limited": {
    bm: "Banyak soalan dalam masa singkat. Rehat sekejap, kemudian cuba lagi.",
    en: "That's a lot of questions in a short time. Take a short break, then try again.",
  },
  "ask.error.bad_request": {
    bm: "Soalan itu tidak dapat dihantar. Cuba soalan yang lebih pendek.",
    en: "That question could not be sent. Try a shorter question.",
  },
  "ask.error.busy": {
    bm: "Cikgu sibuk sekarang. Sila cuba lagi sebentar nanti.",
    en: "Cikgu is busy right now. Please try again in a moment.",
  },
};

const KEY = "ck-lang";
const listeners = [];

/** Current language: saved choice, else the browser language, else English. */
export function getLang() {
  const saved = localStorage.getItem(KEY);
  if (saved === "bm" || saved === "en") return saved;
  return (navigator.language || "").toLowerCase().startsWith("ms") ? "bm" : "en";
}

/** Look up a string. `vars` fills {placeholders}, e.g. t("pend.compare", {ratio: "1.41"}). */
export function t(key, vars = {}) {
  const entry = STRINGS[key];
  if (!entry) return key; // a visible key makes missing text easy to spot
  let text = entry[getLang()] ?? entry.en;
  for (const [name, value] of Object.entries(vars)) text = text.replaceAll(`{${name}}`, value);
  return text;
}

/** Fill every marked element under `root` with text in the current language. */
export function applyI18n(root = document) {
  document.documentElement.lang = getLang() === "bm" ? "ms" : "en";
  root.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
  root.querySelectorAll("[data-i18n-aria]").forEach((el) => el.setAttribute("aria-label", t(el.dataset.i18nAria)));
  root.querySelectorAll("[data-i18n-placeholder]").forEach((el) => { el.placeholder = t(el.dataset.i18nPlaceholder); });
  root.querySelectorAll("[data-i18n-alt]").forEach((el) => { el.alt = t(el.dataset.i18nAlt); });
}

/** Change language, save it, refresh the page text and tell listeners (e.g. canvas labels). */
export function setLang(lang) {
  localStorage.setItem(KEY, lang);
  applyI18n();
  listeners.forEach((fn) => fn(lang));
}

/** Run `fn` whenever the language changes. */
export function onLangChange(fn) {
  listeners.push(fn);
}
