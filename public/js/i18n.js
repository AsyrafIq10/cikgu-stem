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
  // The spec's title, split so "CikguKamek STEM" (the "brand" key) can be highlighted.
  "home.title_a": {
    bm: "Platform Pembelajaran untuk Pelajar Luar Bandar:",
    en: "Learning Platform for Rural Students:",
  },
  "home.cta_labs": { bm: "Mula makmal", en: "Start a lab" },
  "home.cta_tg": { bm: "Tanya Cikgu di Telegram", en: "Ask Cikgu on Telegram" },
  "home.f_lang": { bm: "BM + English", en: "BM + English" },
  "home.f_offline": { bm: "Boleh guna tanpa internet", en: "Works offline" },
  "home.f_data": { bm: "Jimat data", en: "Light on data" },
  "home.toy_tag": { bm: "Cuba sekarang", en: "Try it" },
  "home.toy_hint": {
    bm: "Tarik bola ke tepi dan lepaskan. Kemudian ubah panjang tali.",
    en: "Drag the ball sideways and let go. Then change the string length.",
  },
  "home.toy_len": { bm: "Panjang", en: "Length" },
  "home.toy_period": { bm: "Tempoh", en: "Period" },
  "home.toy_swings": { bm: "Ayunan", en: "Swings" },
  "home.toy_len_label": { bm: "Panjang tali", en: "String length" },
  "home.toy_push": { bm: "Biar ia berayun", en: "Let it swing" },
  "home.labs_title": { bm: "Pilih makmal", en: "Pick a lab" },
  "home.progress": { bm: "{n} daripada {total} makmal dicuba", en: "{n} of {total} labs tried" },
  "home.tried": { bm: "✓ Dicuba", en: "✓ Tried" },
  "home.s_physics": { bm: "Fizik", en: "Physics" },
  "home.s_sound": { bm: "Fizik · Gelombang", en: "Physics · Waves" },
  "home.s_ai": { bm: "Sains komputer · AI", en: "Computer science · AI" },
  "home.l_pendulum": { bm: "Simulasi bandul", en: "Pendulum simulator" },
  "home.l_pendulum_desc": {
    bm: "Ubah panjang, graviti dan sudut. Ukur masa ayunan seperti eksperimen sebenar.",
    en: "Change length, gravity and angle. Time the swing like a real experiment.",
  },
  "home.l_sound": { bm: "Makmal Bunyi", en: "Sound Lab" },
  "home.l_sound_desc": {
    bm: "Lihat suara anda sebagai gelombang, cari picnya dan ukur laju bunyi.",
    en: "See your voice as a wave, find its pitch and measure the speed of sound.",
  },
  "home.l_images": { bm: "Ajar kamera", en: "Teach the camera" },
  "home.l_images_desc": {
    bm: "Tunjukkan beberapa gambar setiap benda dan latih AI imej anda sendiri.",
    en: "Show it a few photos of each thing and train your own image AI.",
  },
  "home.l_spam": { bm: "Penapis spam", en: "Spam filter" },
  "home.l_spam_desc": {
    bm: "Latih penapis dengan mesej penipuan, kemudian cuba mengakalinya.",
    en: "Train a filter on real-looking scam messages, then try to trick it.",
  },
  "home.quiz_title": { bm: "Cabaran pantas", en: "Quick challenge" },
  "home.quiz_count": { bm: "Soalan {n}/{total}", en: "Question {n}/{total}" },
  "home.quiz_next": { bm: "Soalan seterusnya", en: "Next question" },
  "home.quiz_right": { bm: "Betul!", en: "Correct!" },
  "home.quiz_wrong": { bm: "Belum tepat.", en: "Not quite." },
  "home.q1": {
    bm: "Dua bandul mempunyai tali yang sama panjang. Satu bola dua kali lebih berat. Yang mana berayun lebih laju?",
    en: "Two pendulums have the same string length. One ball is twice as heavy. Which one swings faster?",
  },
  "home.q1_a": { bm: "Yang berat", en: "The heavy one" },
  "home.q1_b": { bm: "Yang ringan", en: "The light one" },
  "home.q1_c": { bm: "Sama laju", en: "Both the same" },
  "home.q1_why": {
    bm: "Jisim terbatal: T = 2π√(L/g) tiada jisim di dalamnya. Hanya panjang dan graviti yang penting.",
    en: "Mass cancels out: T = 2π√(L/g) has no mass in it. Only the length and gravity matter.",
  },
  "home.q1_go": { bm: "Uji dalam makmal Bandul →", en: "Test it in the Pendulum lab →" },
  "home.q2": {
    bm: "Pada petang yang panas, adakah bunyi bergerak lebih laju atau lebih perlahan berbanding pagi yang sejuk?",
    en: "On a hot afternoon, does sound travel faster or slower than on a cold morning?",
  },
  "home.q2_a": { bm: "Lebih laju", en: "Faster" },
  "home.q2_b": { bm: "Lebih perlahan", en: "Slower" },
  "home.q2_c": { bm: "Sama", en: "The same" },
  "home.q2_why": {
    bm: "Lebih laju. Molekul udara panas bergerak lebih laju, jadi bunyi bertambah laju kira-kira 0.6 m/s bagi setiap 1 °C.",
    en: "Faster. Molecules in warm air move faster, so sound speeds up by about 0.6 m/s for every 1 °C.",
  },
  "home.q2_go": { bm: "Ukur dalam Makmal Bunyi →", en: "Measure it in the Sound Lab →" },
  "home.q3": {
    bm: "Penapis spam tidak pernah melihat perkataan “W1NNER”. Berapa banyak perkataan itu dikira semasa ia memeriksa mesej?",
    en: "A spam filter has never seen the word “W1NNER”. How much does that word count when it checks a message?",
  },
  "home.q3_a": { bm: "Banyak, ke arah spam", en: "A lot, towards spam" },
  "home.q3_b": { bm: "Langsung tidak dikira", en: "Nothing at all" },
  "home.q3_c": { bm: "Banyak, ke arah biasa", en: "A lot, towards normal" },
  "home.q3_why": {
    bm: "Tidak dikira. Penapis hanya kenal perkataan daripada contoh latihannya, sebab itu penipu salah eja perkataan. Tambah satu contoh dan ia belajar.",
    en: "Nothing. The filter only knows words from its training examples, which is why scammers misspell words. Add one example and it learns.",
  },
  "home.q3_go": { bm: "Cuba akali penapis spam →", en: "Try to trick the spam filter →" },
  "home.q4": {
    bm: "Anda melatih AI kamera dengan 20 gambar kucing dan 2 gambar anjing. Apakah yang paling mungkin salah?",
    en: "You train the camera AI with 20 photos of cats and only 2 of dogs. What is most likely to go wrong?",
  },
  "home.q4_a": { bm: "Banyak anjing dipanggil kucing", en: "It calls many dogs cats" },
  "home.q4_b": { bm: "Banyak kucing dipanggil anjing", en: "It calls many cats dogs" },
  "home.q4_c": { bm: "Tiada, 22 gambar sudah cukup", en: "Nothing, 22 photos is plenty" },
  "home.q4_why": {
    bm: "Data tidak seimbang: dengan lebih banyak contoh kucing, AI condong kepada 'kucing'. Beri setiap kelas jumlah gambar yang hampir sama.",
    en: "Unbalanced data: with far more cat examples, the AI leans towards 'cat'. Give each class a similar number of photos.",
  },
  "home.q4_go": { bm: "Latih AI kamera anda →", en: "Train your camera AI →" },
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
  "home.more_title": { bm: "Cara lain untuk belajar", en: "More ways to learn" },
  "card.library": { bm: "Pustaka", en: "Library" },
  "card.library_desc": { bm: "Buku dan nota yang dikongsi pelajar.", en: "Books and notes shared by students." },
  "card.telegram": { bm: "Panduan Telegram", en: "Telegram Guide" },
  "card.telegram_desc": { bm: "Tanya Cikgu dengan teks, suara atau gambar.", en: "Ask Cikgu by text, voice or photo." },

  // ---- Library ----
  "library.doc_title": { bm: "CikguKamek STEM: Pustaka", en: "CikguKamek STEM: Library" },
  "library.title": { bm: "Pustaka", en: "Library" },
  "lib.eyebrow": { bm: "Dibuat oleh pelajar", en: "Made by students" },
  "lib.lead": {
    bm: "Buku subjek yang dibuat oleh pelajar: nota, PDF dan gambar. Baca, atau buat buku anda sendiri.",
    en: "Subject books made by students: notes, PDFs and pictures. Read them, or make your own.",
  },
  "lib.notice": {
    bm: "Muat naik hanya bahan yang anda buat sendiri atau dibenarkan untuk dikongsi. Tiada buku teks berhak cipta.",
    en: "Only upload material you made or are allowed to share. No copyrighted textbooks.",
  },
  "lib.search_label": { bm: "Cari buku", en: "Search books" },
  "lib.search_ph": { bm: "Cari tajuk, topik atau nama", en: "Search title, topic or name" },
  "lib.subject": { bm: "Subjek", en: "Subject" },
  "lib.all_subjects": { bm: "Semua subjek", en: "All subjects" },
  "lib.s_physics": { bm: "Fizik", en: "Physics" },
  "lib.s_maths": { bm: "Matematik", en: "Maths" },
  "lib.s_programming": { bm: "Pengaturcaraan", en: "Programming" },
  "lib.s_electronics": { bm: "Elektronik", en: "Electronics" },
  "lib.s_chemistry": { bm: "Kimia", en: "Chemistry" },
  "lib.s_biology": { bm: "Biologi", en: "Biology" },
  "lib.s_engineering": { bm: "Kejuruteraan", en: "Engineering" },
  "lib.s_other": { bm: "Lain-lain", en: "Other" },
  "lib.new": { bm: "+ Buku baharu", en: "+ New book" },
  "lib.loading": { bm: "Memuatkan…", en: "Loading…" },
  "lib.offline": {
    bm: "Anda di luar talian. Pustaka perlukan internet; makmal masih berfungsi.",
    en: "You are offline. The Library needs internet; the labs still work.",
  },
  "lib.count": { bm: "{n} buku", en: "{n} books" },
  "lib.none": { bm: "Tiada buku ditemui. Cuba carian lain, atau buat buku pertama!", en: "No books found. Try another search, or make the first one!" },
  "lib.card_meta": { bm: "oleh {owner} · {lang} · {n} bahan", en: "by {owner} · {lang} · {n} materials" },
  "lib.book_meta": { bm: "oleh {owner} · {lang} · {date}", en: "by {owner} · {lang} · {date}" },
  "lib.back": { bm: "← Semua buku", en: "← All books" },
  "lib.edit": { bm: "Sunting", en: "Edit" },
  "lib.delete_book": { bm: "Padam buku", en: "Delete book" },
  "lib.materials": { bm: "Bahan", en: "Materials" },
  "lib.no_materials": { bm: "Belum ada bahan.", en: "No materials yet." },
  "lib.download": { bm: "Muat turun", en: "Download" },
  "lib.remove": { bm: "Buang", en: "Remove" },
  "lib.add_file": { bm: "Tambah fail", en: "Add a file" },
  "lib.file_rules": { bm: "PDF, PNG atau JPG, maksimum 4 MB setiap satu, 10 fail setiap buku.", en: "PDF, PNG or JPG, up to 4 MB each, 10 files per book." },
  "lib.pick": { bm: "Pilih fail", en: "Choose files" },
  "lib.uploading": { bm: "Memuat naik {i}/{n}: {name}…", en: "Uploading {i}/{n}: {name}…" },
  "lib.uploaded": { bm: "Siap dimuat naik.", en: "Upload finished." },
  "lib.add_note": { bm: "Tambah nota teks", en: "Add a text note" },
  "lib.note_title": { bm: "Tajuk nota", en: "Note title" },
  "lib.note_text": { bm: "Nota", en: "Note" },
  "lib.save_note": { bm: "Simpan nota", en: "Save note" },
  "lib.note_saved": { bm: "Nota disimpan.", en: "Note saved." },
  "lib.ask_title": { bm: "Tanya Cikgu tentang buku ini", en: "Ask Cikgu about this book" },
  "lib.ask_hint": { bm: "Cikgu membaca nota dan PDF dalam buku ini dan menjawab dalam bahasa anda.", en: "Cikgu reads the notes and PDFs in this book and answers in your language." },
  "lib.ask_label": { bm: "Soalan anda", en: "Your question" },
  "lib.ask_ph": { bm: "Contoh: Terangkan hukum Ohm dengan contoh", en: "Example: Explain Ohm's law with an example" },
  "lib.sources": { bm: "Bahan yang dibaca Cikgu: {names}", en: "Materials Cikgu read: {names}" },
  "lib.report": { bm: "Laporkan buku ini", en: "Report this book" },
  "lib.report_why": { bm: "Apa masalahnya?", en: "What is wrong?" },
  "lib.r_copyright": { bm: "Bahan berhak cipta", en: "Copyrighted material" },
  "lib.r_wrong": { bm: "Kandungan salah atau mengelirukan", en: "Wrong or misleading content" },
  "lib.r_offensive": { bm: "Kesat atau spam", en: "Offensive or spam" },
  "lib.r_other": { bm: "Lain-lain", en: "Something else" },
  "lib.report_send": { bm: "Hantar laporan", en: "Send report" },
  "lib.reported": { bm: "Terima kasih. Laporan anda telah disimpan.", en: "Thank you. Your report was saved." },
  "lib.new_title": { bm: "Buku baharu", en: "New book" },
  "lib.edit_title": { bm: "Sunting buku", en: "Edit book" },
  "lib.nickname": { bm: "Nama samaran anda (dipaparkan pada buku anda)", en: "Your nickname (shown on your books)" },
  "lib.nick_hint": {
    bm: "Tiada akaun diperlukan. Telefon ini akan ingat bahawa buku yang anda buat adalah milik anda.",
    en: "No account needed. This phone remembers that the books you make are yours.",
  },
  "lib.title_label": { bm: "Tajuk", en: "Title" },
  "lib.lang": { bm: "Bahasa buku", en: "Language of the book" },
  "lib.desc": { bm: "Penerangan ringkas", en: "Short description" },
  "lib.save": { bm: "Simpan", en: "Save" },
  "lib.confirm_remove": { bm: "Buang \"{name}\"?", en: "Remove \"{name}\"?" },
  "lib.confirm_delete": {
    bm: "Padam \"{title}\" dan semua failnya? Ini tidak boleh dibatalkan.",
    en: "Delete \"{title}\" and all its files? This cannot be undone.",
  },
  "lib.err.general": { bm: "Ada masalah. Sila cuba lagi.", en: "Something went wrong. Please try again." },
  "lib.err.offline": { bm: "Anda di luar talian.", en: "You are offline." },
  "lib.err.network": { bm: "Tidak dapat menghubungi pelayan. Semak sambungan anda.", en: "Could not reach the server. Check your connection." },
  "lib.err.timeout": { bm: "Sambungan terlalu perlahan. Cuba lagi.", en: "The connection was too slow. Try again." },
  "lib.err.rate_limited": { bm: "Terlalu banyak cubaan hari ini. Cuba lagi esok.", en: "Too many tries today. Please try again tomorrow." },
  "lib.err.not_found": { bm: "Buku ini tidak wujud lagi.", en: "This book no longer exists." },
  "lib.err.forbidden": {
    bm: "Hanya peranti yang membuat buku ini boleh mengubahnya.",
    en: "Only the device that made this book can change it.",
  },
  "lib.err.bad_type": { bm: "Hanya fail PDF, PNG atau JPG dibenarkan.", en: "Only PDF, PNG or JPG files are allowed." },
  "lib.err.too_large": { bm: "Fail terlalu besar (maksimum 4 MB).", en: "The file is too big (max 4 MB)." },
  "lib.err.empty_file": { bm: "Fail itu kosong.", en: "That file is empty." },
  "lib.err.too_many_files": { bm: "Buku ini sudah ada 10 fail (had maksimum).", en: "This book already has 10 files (the maximum)." },
  "lib.err.too_many_notes": { bm: "Buku ini sudah ada 20 nota (had maksimum).", en: "This book already has 20 notes (the maximum)." },
  "lib.err.storage_unavailable": {
    bm: "Storan fail belum disediakan. Nota teks masih boleh disimpan.",
    en: "File storage isn't set up yet. Text notes still work.",
  },
  "lib.err.bad_identity": { bm: "Ralat peranti. Muat semula halaman dan cuba lagi.", en: "Device error. Reload the page and try again." },
  "lib.err.form": {
    bm: "Semak borang: tajuk sekurang-kurangnya 3 aksara, nama samaran sekurang-kurangnya 2.",
    en: "Check the form: the title needs at least 3 characters, the nickname at least 2.",
  },
  "lib.err.bad_request": { bm: "Semak maklumat yang diisi.", en: "Please check what you entered." },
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
  "tg.c_check": {
    bm: "Semak sama ada mesej nampak seperti penipuan: hantar /check, kemudian hantar atau forward mesej itu (teks atau tangkapan skrin). Mesej itu tidak disimpan.",
    en: "Check whether a message looks like a scam: send /check, then send or forward the message (text or a screenshot). The message is not saved.",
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
  "labs.eyebrow": { bm: "Belajar dengan membuat", en: "Learn by doing" },
  "labs.tabs": { bm: "Jenis makmal", en: "Lab type" },
  "labs.tab_physics": { bm: "Fizik", en: "Physics" },
  "labs.tab_ai": { bm: "Komputer/AI", en: "Computer/AI" },
  "labs.tab_sound": { bm: "Bunyi", en: "Sound" },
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
  "ai.cam_front": { bm: "Tukar ke kamera depan", en: "Switch to front camera" },
  "ai.cam_back": { bm: "Tukar ke kamera belakang", en: "Switch to back camera" },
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
    bm: "Beri setiap kelas nama pendek dan terangkan gambar apa yang tergolong dalamnya, supaya semua orang tahu apa yang diuji. Kemudian tambah sehingga 20 gambar: tekan lama \"Tahan untuk tambah\", atau pilih dari galeri.",
    en: "Give each class a short name and describe which photos belong in it, so everyone knows what is being tested. Then add up to 20 photos: press and hold \"Hold to add\", or pick from your gallery.",
  },
  "ai.class_default": { bm: "Kelas {n}", en: "Class {n}" },
  "ai.class_name": { bm: "Nama kelas {n}", en: "Class {n} name" },
  "ai.class_desc": { bm: "Penerangan kelas {n}: gambar apa yang tergolong di sini", en: "Class {n} description: which photos belong here" },
  "ai.desc_ph_1": { bm: "Gambar apa di sini? cth. pen apa-apa warna, dari pelbagai sudut", en: "Which photos go here? e.g. pens of any colour, from different angles" },
  "ai.desc_ph_2": { bm: "Gambar apa di sini? cth. buku terbuka atau tertutup, di atas meja", en: "Which photos go here? e.g. books, open or closed, on a desk" },
  "ai.desc_ph_3": { bm: "Gambar apa di sini? cth. tangan kosong di depan kamera", en: "Which photos go here? e.g. an empty hand in front of the camera" },
  "ai.result_desc": { bm: "{name} bermaksud: {desc}", en: "{name} means: {desc}" },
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
  // Computer/AI tab: Images | Spam filter
  "ai.mode_label": { bm: "Pilih makmal AI", en: "Choose an AI lab" },
  "ai.mode_images": { bm: "Gambar", en: "Images" },
  "ai.mode_spam": { bm: "Penapis spam", en: "Spam filter" },

  // Spam filter lab
  "spam.title": { bm: "Penapis spam: ajar komputer mengesan mesej penipuan", en: "Spam filter: teach a computer to spot scam messages" },
  "spam.intro": {
    bm: "Aplikasi e-mel dan telefon belajar rupa spam daripada contoh. Beri komputer contoh mesej spam dan mesej biasa, latih ia, dan lihat apa yang ia pelajari.",
    en: "Email and phone apps learn what spam looks like from examples. Give the computer examples of spam and normal messages, train it, and see what it learned.",
  },
  "spam.privacy": {
    bm: "Semuanya berjalan pada peranti anda. Mesej anda tidak dimuat naik atau disimpan di mana-mana.",
    en: "Everything runs on your device. Your messages are not uploaded or saved anywhere.",
  },
  "spam.s1_title": { bm: "1. Data: beri contoh", en: "1. Data: give it examples" },
  "spam.input_label": { bm: "Taip atau tampal mesej", en: "Type or paste a message" },
  "spam.add_spam": { bm: "Tambah sebagai spam", en: "Add as spam" },
  "spam.add_normal": { bm: "Tambah sebagai bukan spam", en: "Add as not spam" },
  "spam.starter": { bm: "Muat 32 contoh mesej", en: "Load 32 example messages" },
  "spam.clear": { bm: "Padam semua", en: "Clear all" },
  "spam.list_spam": { bm: "Spam", en: "Spam" },
  "spam.list_normal": { bm: "Bukan spam", en: "Not spam" },
  "spam.list_empty": { bm: "Belum ada mesej.", en: "No messages yet." },
  "spam.delete": { bm: "Padam: {text}", en: "Delete: {text}" },
  "spam.start_hint": {
    bm: "Muat contoh mesej untuk bermula dengan cepat, atau tambah mesej anda sendiri.",
    en: "Load the example messages to start quickly, or add your own.",
  },
  "spam.type_first": { bm: "Taip mesej dahulu.", en: "Type a message first." },
  "spam.full": { bm: "Maksimum {max} mesej. Padam beberapa dahulu.", en: "{max} messages at most. Delete some first." },
  "spam.duplicate": { bm: "Mesej itu sudah ada dalam senarai.", en: "That message is already in the list." },
  "spam.added_spam": { bm: "Ditambah ke Spam ({n} kini).", en: "Added to Spam ({n} now)." },
  "spam.added_normal": { bm: "Ditambah ke Bukan spam ({n} kini).", en: "Added to Not spam ({n} now)." },
  "spam.starter_loaded": { bm: "{n} contoh mesej dimuatkan. Sekarang tekan Latih.", en: "{n} example messages loaded. Now press Train." },
  "spam.replace_confirm": { bm: "Ganti mesej anda sendiri dengan set ini?", en: "Replace your own messages with this set?" },
  "spam.clear_confirm": { bm: "Padam semua mesej?", en: "Delete all messages?" },

  "spam.s2_title": { bm: "2. Latih", en: "2. Train" },
  "spam.train": { bm: "Latih", en: "Train" },
  "spam.retrain": { bm: "Data berubah: tekan Latih sekali lagi.", en: "The data changed: press Train again." },
  "spam.problem_need_spam": { bm: "Tambah sekurang-kurangnya satu mesej spam dahulu.", en: "Add at least one spam message first." },
  "spam.problem_need_normal": { bm: "Tambah sekurang-kurangnya satu mesej bukan spam dahulu.", en: "Add at least one normal (not spam) message first." },
  "spam.trained": {
    bm: "Siap! Ia belajar daripada {spam} spam dan {normal} mesej biasa, dan kini mengenal {words} perkataan.{warn}",
    en: "Done! It learned from {spam} spam and {normal} normal messages, and now knows {words} different words.{warn}",
  },
  "spam.warn_few": { bm: "Tetapi itu sedikit: jangkaannya mungkin lemah.", en: "But that is not much data: its guesses may be weak." },
  "spam.warn_unbalanced": {
    bm: "Tetapi data tidak seimbang: satu jenis jauh lebih banyak, jadi ia condong ke arah jenis itu.",
    en: "But the data is unbalanced: one kind has far more messages, so it leans towards that kind.",
  },

  "spam.s3_title": { bm: "3. Uji mesej baharu", en: "3. Test a new message" },
  "spam.test_label": { bm: "Mesej untuk disemak", en: "Message to check" },
  "spam.check": { bm: "Semak", en: "Check" },
  "spam.train_first": { bm: "Latih model dahulu (langkah 2).", en: "Train the model first (step 2)." },
  "spam.v_spam": { bm: "Spam ({pct}% pasti)", en: "Spam ({pct}% sure)" },
  "spam.v_normal": { bm: "Bukan spam (hanya {pct}% spam)", en: "Not spam (only {pct}% spam)" },
  "spam.v_unsure": { bm: "Tidak pasti ({pct}% spam)", en: "Not sure ({pct}% spam)" },
  "spam.words_key": {
    bm: "Setiap perkataan: merah menolak ke arah spam, hijau ke arah bukan spam, kelabu tidak pernah dilihat semasa latihan.",
    en: "Each word: red pushes towards spam, green towards not spam, grey was never seen in training.",
  },
  "spam.w_unknown": { bm: "Tidak pernah dilihat: tidak dikira", en: "Never seen: counts for nothing" },
  "spam.w_spam": { bm: "{x} kali lebih kerap dalam spam", en: "{x} times more common in spam" },
  "spam.w_normal": { bm: "{x} kali lebih kerap dalam mesej biasa", en: "{x} times more common in normal messages" },
  "spam.explain_start": {
    bm: "Sebelum membaca apa-apa perkataan, ia bermula pada {pct}% spam, kerana {s} daripada {n} mesej latihan ialah spam.",
    en: "Before reading any word, it starts at {pct}% spam, because {s} of the {n} training messages were spam.",
  },
  "spam.explain_spam": { bm: "Petunjuk spam terkuat: {words}.", en: "Strongest spam clues: {words}." },
  "spam.explain_normal": { bm: "Petunjuk mesej biasa terkuat: {words}.", en: "Strongest normal clues: {words}." },
  "spam.explain_unknown": {
    bm: "{n} daripada {total} perkataan tidak pernah dilihat, jadi ia tidak dikira langsung.",
    en: "{n} of the {total} words were never seen, so they count for nothing.",
  },

  "spam.top_title": { bm: "Apa yang model pelajari", en: "What the model learned" },
  "spam.top_spam": { bm: "Petunjuk spam terkuat", en: "Strongest spam clues" },
  "spam.top_normal": { bm: "Petunjuk mesej biasa terkuat", en: "Strongest normal clues" },
  "spam.top_untrained": { bm: "Latih dahulu.", en: "Train first." },
  "spam.top_none": { bm: "Belum cukup data.", en: "Not enough data yet." },
  "spam.top_note": {
    bm: "\"×4\" bermaksud perkataan itu 4 kali lebih kerap dalam jenis mesej itu. Model tidak faham makna: perkataan kecil seperti \"a\" atau \"at\" juga dikira, jika kebetulan lebih kerap dalam satu jenis.",
    en: "\"×4\" means the word is 4 times more common in that kind of message. The model does not understand meaning: small words like \"a\" or \"at\" count too, if they happen to appear more in one kind.",
  },

  "spam.exp_title": { bm: "Cuba eksperimen ini", en: "Try these experiments" },
  "spam.exp_few": { bm: "Data terlalu sedikit: latih dengan 4 mesej sahaja.", en: "Too little data: train on only 4 messages." },
  "spam.exp_unbalanced": { bm: "Data tidak seimbang: 16 spam tetapi hanya 2 mesej biasa.", en: "Unbalanced data: 16 spam but only 2 normal messages." },
  "spam.exp_trick": { bm: "Helah penipu: eja perkataan secara salah.", en: "The spammer's trick: misspell the words." },
  "spam.exp_both": { bm: "Mesej biasa yang ada perkataan berbunyi spam.", en: "An innocent message with a spammy word." },
  "spam.exp_loaded": { bm: "Eksperimen dimuatkan ({n} mesej) dan dilatih.", en: "Experiment loaded ({n} messages) and trained." },
  "spam.note_few": {
    bm: "Dengan 4 mesej, model hanya kenal beberapa perkataan, jadi kebanyakan perkataan mesej ini kelabu dan ia tidak pasti. Muat 32 contoh, latih semula dan semak lagi: ia menjadi pasti.",
    en: "With 4 messages the model knows only a few words, so most words of this message are grey and it is not sure. Load the 32 examples, train again and check again: now it is sure.",
  },
  "spam.note_unbalanced": {
    bm: "Mesej biasa ini dianggap spam! Model melihat 16 spam dan hanya 2 mesej biasa, jadi ia bermula dengan meneka spam, dan tiada perkataan yang dikenalinya. Muat 32 contoh (seimbang), latih semula dan semak lagi.",
    en: "This normal message is called spam! The model saw 16 spam and only 2 normal messages, so it starts by guessing spam, and it knows none of the words. Load the 32 examples (balanced), train again and check again.",
  },
  "spam.note_trick": {
    bm: "Ejaan salah (W0N, PR1ZE) ialah perkataan baharu bagi model, jadi semuanya kelabu dan ia tidak pasti. Mesej ini sudah ada dalam kotak langkah 1: tekan \"Tambah sebagai spam\", latih semula, kemudian uji \"W0N RM1000 PR1ZE, CL41M N0W\". Penapis sebenar juga terus belajar begini.",
    en: "Misspellings (W0N, PR1ZE) are new words to the model, so they are all grey and it is not sure. The message is already in the step 1 box: press \"Add as spam\", train again, then test \"W0N RM1000 PR1ZE, CL41M N0W\". Real filters keep learning like this.",
  },
  "spam.note_both": {
    bm: "Mesej ini tidak berbahaya, tetapi \"free\" kerap muncul dalam spam, jadi ia tidak pasti. Ini dipanggil positif palsu. Tambah beberapa mesej sekolah biasa yang ada \"free\" sebagai bukan spam, latih semula dan lihat perubahannya.",
    en: "This message is harmless, but \"free\" appears a lot in spam, so it is not sure. This is called a false positive. Add a few normal school messages containing \"free\" as not spam, train again and watch it change.",
  },

  "spam.how_title": { bm: "Bagaimana ia berfungsi?", en: "How does it work?" },
  "spam.e1": {
    bm: "Mesej dengan label: spam atau bukan spam. Model hanya sebaik contoh-contoh ini.",
    en: "Messages with a label: spam or not spam. The model can only be as good as these examples.",
  },
  "spam.e2_t": { bm: "Mengira", en: "Counting" },
  "spam.e2": {
    bm: "Bagi setiap perkataan, ia mengira berapa mesej spam dan berapa mesej biasa yang mengandunginya. Semua pautan web dikira sebagai satu perkataan, \"link\".",
    en: "For every word it counts how many spam messages and how many normal messages contain it. Web links all count as one word, \"link\".",
  },
  "spam.e3": {
    bm: "Untuk mesej baharu, ia bermula dari betapa biasanya spam dalam data, kemudian setiap perkataan menambah bukti ke satu arah. Ini dipanggil Naive Bayes, kaedah yang digunakan oleh penapis spam e-mel awal.",
    en: "For a new message it starts from how common spam was in the data, then each word adds evidence one way or the other. This is called Naive Bayes, the method early email spam filters used.",
  },
  "spam.e4_t": { bm: "Had", en: "Limits" },
  "spam.e4": {
    bm: "Ia tidak faham makna, hanya perkataan yang pernah muncul. Helah baharu dapat memperdayanya sehingga seseorang menambah contoh baharu, sebab itu penapis spam sebenar terus belajar.",
    en: "It does not understand meaning, only which words appeared before. New tricks fool it until someone adds new examples, which is why real spam filters keep learning.",
  },

  "spam.ctx_model": { bm: "Model", en: "Model" },
  "spam.ctx_trained": { bm: "Sudah dilatih", en: "Trained" },
  "spam.ctx_experiment": { bm: "Eksperimen", en: "Experiment" },
  "spam.ctx_result": { bm: "Peluang spam", en: "Spam chance" },
  "spam.ctx_prior": { bm: "Titik mula (sebelum membaca perkataan)", en: "Starting point (before reading words)" },
  "spam.ctx_unknown": { bm: "Perkataan tidak pernah dilihat", en: "Words never seen" },
  "spam.q_explain": { bm: "Kenapa ia memberi jawapan ini?", en: "Why did it give this answer?" },
  "spam.q_wrong": { bm: "Bagaimana saya boleh jadikan penapis ini lebih baik?", en: "How can I make this filter better?" },
  "spam.q_real": { bm: "Bagaimana penapis spam sebenar berbeza?", en: "How are real spam filters different?" },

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

  // ---- Sound Lab ----
  "snd.title": { bm: "Makmal Bunyi: lihat dan ukur bunyi", en: "Sound Lab: see and measure sound" },
  "snd.intro": {
    bm: "Bunyi ialah udara yang bergetar ke depan dan ke belakang. Bergumam, bersiul atau mainkan nada, kemudian lihat gelombangnya, frekuensinya dan panjang gelombangnya.",
    en: "Sound is air vibrating back and forth. Hum, whistle or play a tone, then see its wave, its frequency and its wavelength.",
  },
  "snd.privacy": {
    bm: "Bunyi mikrofon dianalisis pada peranti anda. Tiada apa-apa dirakam atau dimuat naik.",
    en: "The microphone sound is analysed on your device. Nothing is recorded or uploaded.",
  },
  "snd.mic_on": { bm: "Hidupkan mikrofon", en: "Turn on microphone" },
  "snd.mic_off": { bm: "Matikan mikrofon", en: "Turn off microphone" },
  "snd.mic_label": { bm: "Mikrofon", en: "Microphone" },
  "snd.freeze": { bm: "Bekukan", en: "Freeze" },
  "snd.unfreeze": { bm: "Teruskan", en: "Unfreeze" },
  "snd.freq": { bm: "Frekuensi f", en: "Frequency f" },
  "snd.note": { bm: "Not muzik", en: "Musical note" },
  "snd.lambda": { bm: "Panjang gelombang λ = v / f", en: "Wavelength λ = v / f" },
  "snd.period": { bm: "Tempoh T = 1 / f", en: "Period T = 1 / f" },
  "snd.clarity": { bm: "Kejelasan pic", en: "Pitch clarity" },
  "snd.none": { bm: "tiada pic jelas", en: "no clear pitch" },
  "snd.off": { bm: "dimatikan", en: "off" },
  "snd.wave_title": { bm: "Bentuk gelombang (tekanan udara melawan masa)", en: "Waveform (air pressure against time)" },
  "snd.wave_label": { bm: "Gelombang bunyi", en: "The sound wave" },
  "snd.spec_title": { bm: "Spektrum (frekuensi yang ada dalam bunyi)", en: "Spectrum (which frequencies are in the sound)" },
  "snd.spec_label": { bm: "Spektrum bunyi", en: "Spectrum of the sound" },
  "snd.level_title": { bm: "Kekuatan bunyi dalam 3 saat terakhir", en: "Loudness over the last 3 seconds" },
  "snd.level_label": { bm: "Kekuatan bunyi melawan masa", en: "Loudness against time" },
  "snd.level_axis": { bm: "kuat ↑", en: "louder ↑" },
  "snd.no_signal": { bm: "Hidupkan mikrofon atau mainkan nada", en: "Turn on the microphone or play a tone" },
  "snd.v_title": { bm: "Laju bunyi", en: "Speed of sound" },
  "snd.temp": { bm: "Suhu udara (°C)", en: "Air temperature (°C)" },
  "snd.v_note": {
    bm: "v ≈ 331 + 0.6 × T. Panjang gelombang dikira daripada frekuensi anda dan laju ini; ia tidak diukur secara terus.",
    en: "v ≈ 331 + 0.6 × T. The wavelength is calculated from your frequency and this speed; it is not measured directly.",
  },
  "snd.gen_title": { bm: "Penjana nada", en: "Tone generator" },
  "snd.tone_f": { bm: "Frekuensi", en: "Frequency" },
  "snd.shape": { bm: "Bentuk gelombang", en: "Wave shape" },
  "snd.shape_sine": { bm: "Sinus (nada tulen)", en: "Sine (pure tone)" },
  "snd.shape_triangle": { bm: "Segi tiga (lembut)", en: "Triangle (soft)" },
  "snd.shape_square": { bm: "Segi empat (berdengung)", en: "Square (buzzy)" },
  "snd.volume": { bm: "Kelantangan", en: "Volume" },
  "snd.beats": { bm: "Tambah nada kedua (rentak / beats)", en: "Add a second tone (beats)" },
  "snd.beat_df": { bm: "Nada kedua lebih tinggi sebanyak", en: "Second tone is higher by" },
  "snd.beat_second": { bm: "Nada kedua", en: "Second tone" },
  "snd.beat_label": { bm: "Frekuensi rentak", en: "Beat frequency" },
  "snd.play": { bm: "Mainkan nada", en: "Play tone" },
  "snd.stop": { bm: "Hentikan nada", en: "Stop tone" },
  "snd.tone_info": { bm: "Nada ini: {f} Hz ({note}), λ = {lambda}.", en: "This tone: {f} Hz ({note}), λ = {lambda}." },
  "snd.beat_info": {
    bm: "Dengan nada kedua {f2} Hz, anda dengar {beat} denyutan sesaat (|f₁ − f₂|).",
    en: "With the second tone at {f2} Hz you hear {beat} pulses per second (|f₁ − f₂|).",
  },
  "snd.safety": { bm: "Mula dengan perlahan, dan jangan dekatkan pembesar suara ke telinga.", en: "Start quiet, and never hold the speaker against your ear." },
  "snd.tip_self": {
    bm: "Tip: hidupkan mikrofon juga, dan ia akan mengukur nada telefon itu sendiri.",
    en: "Tip: turn on the microphone as well, and it measures the phone's own tone.",
  },
  "snd.how_title": { bm: "Apa yang saya lihat?", en: "What am I looking at?" },
  "snd.e_freq": {
    bm: "Frekuensi: berapa kali sesaat udara bergetar. Frekuensi lebih tinggi = pic lebih tinggi.",
    en: "Frequency: how many times per second the air vibrates. Higher frequency = higher pitch.",
  },
  "snd.e_lambda": {
    bm: "Panjang gelombang: jarak antara dua mampatan udara. λ = v / f, jadi pic lebih tinggi bermakna panjang gelombang lebih pendek.",
    en: "Wavelength: the distance between two squeezes of air. λ = v / f, so a higher pitch has a shorter wavelength.",
  },
  "snd.e_amp": {
    bm: "Amplitud: saiz gelombang. Lebih besar = lebih kuat; pic tetap sama.",
    en: "Amplitude: how big the wave is. Bigger = louder; the pitch stays the same.",
  },
  "snd.e_shape": {
    bm: "Bentuk gelombang: gelombang sinus ialah satu frekuensi. Gelombang segi empat dan segi tiga (dan suara anda) juga ada nada atas (overtone) pada 2f, 3f, ... Sebab itu not yang sama berbunyi berbeza pada alat muzik berlainan.",
    en: "Wave shape: a sine wave is one frequency. Square and triangle waves (and your voice) also contain overtones at 2f, 3f, ... That is why the same note sounds different on different instruments.",
  },
  "snd.e_beats": {
    bm: "Rentak (beats): dua nada yang berbeza beberapa Hz saling menguat dan membatalkan, jadi bunyi menjadi kuat dan perlahan |f₁ − f₂| kali sesaat.",
    en: "Beats: two tones a few Hz apart add up and cancel in turn, so the sound gets louder and quieter |f₁ − f₂| times per second.",
  },
  "snd.ready": {
    bm: "Hidupkan mikrofon, kemudian bergumam atau bersiul. Atau mainkan nada di bawah.",
    en: "Turn on the microphone, then hum or whistle. Or play a tone below.",
  },
  "snd.listening": { bm: "Mendengar… bergumam, bersiul atau mainkan nada.", en: "Listening… hum, whistle or play a tone." },
  "snd.found": { bm: "Pic jelas ditemui.", en: "Clear pitch found." },
  "snd.unclear": {
    bm: "Ada bunyi, tetapi tiada pic yang jelas (bising, atau beberapa not serentak).",
    en: "Sound heard, but no clear pitch (noise, or several notes at once).",
  },
  "snd.tone_direct": {
    bm: "Graf menunjukkan nada yang dimainkan. Hidupkan mikrofon untuk mengukur bunyi sebenar di dalam bilik.",
    en: "The graphs show the tone being played. Turn on the microphone to measure the real sound in the room.",
  },
  "snd.mic_https": {
    bm: "Pelayar ini tidak membenarkan mikrofon di sini (ia perlukan HTTPS). Penjana nada masih berfungsi.",
    en: "This browser doesn't allow the microphone here (it needs HTTPS). The tone generator still works.",
  },
  "snd.no_mic": { bm: "Tiada mikrofon ditemui pada peranti ini. Penjana nada masih berfungsi.", en: "No microphone found on this device. The tone generator still works." },
  "snd.mic_denied": {
    bm: "Kebenaran mikrofon ditolak. Benarkan mikrofon untuk laman ini dalam tetapan pelayar, kemudian cuba lagi.",
    en: "Microphone permission was refused. Allow the microphone for this site in the browser settings, then try again.",
  },
  "snd.mic_error": { bm: "Mikrofon tidak dapat dihidupkan. Tutup aplikasi lain yang menggunakannya dan cuba lagi.", en: "The microphone could not start. Close other apps using it and try again." },
  "snd.q_explain": { bm: "Terangkan apa yang saya lihat", en: "Explain what I am seeing" },
  "snd.q_wavelength": { bm: "Kenapa pic tinggi ada panjang gelombang pendek?", en: "Why does a high pitch have a short wavelength?" },
  "snd.q_beats": { bm: "Bagaimana rentak (beats) berlaku?", en: "How do beats happen?" },
  "snd.q_tube": { bm: "Kenapa laju bunyi saya berbeza daripada teori?", en: "Why is my speed of sound different from the theory?" },

  // Sound Lab: resonance tube experiment
  "tube.title": { bm: "Eksperimen: ukur laju bunyi dengan tiub", en: "Experiment: measure the speed of sound with a tube" },
  "tube.intro": {
    bm: "Tiup perlahan merentasi mulut tiub yang ada air di dasarnya, dan ia berbunyi satu nada. Suku panjang gelombang muat dalam udara di atas air, jadi turus udara yang lebih panjang memberi nada yang lebih rendah.",
    en: "Blow gently across the top of a tube with water at the bottom, and it sings one note. A quarter of a wavelength fits in the air above the water, so a longer air column gives a lower note.",
  },
  "tube.s1": {
    bm: "Guna sesuatu yang bersisi lurus: gelas tinggi, silinder penyukat, paip, atau straw yang dicelup dalam segelas air.",
    en: "Use something with straight sides: a tall glass, a measuring cylinder, a pipe, or a straw dipped in a glass of water.",
  },
  "tube.s2": {
    bm: "Ukur L, dari permukaan air ke mulut tiub, dan lebar dalam d.",
    en: "Measure L, from the water surface to the top, and the inside width d.",
  },
  "tube.s3": {
    bm: "Hidupkan mikrofon (di atas), tiup merentasi mulut tiub sehingga dapat nada yang jelas, kemudian tekan \"Guna bacaan\".",
    en: "Turn on the microphone (above), blow across the top until you get a clear note, then press \"Use the reading\".",
  },
  "tube.s4": {
    bm: "Simpan cubaan itu. Ubah aras air dan ulang: 3 panjang atau lebih, sekurang-kurangnya 5 cm berbeza.",
    en: "Save the run. Change the water level and repeat: 3 or more lengths, at least 5 cm apart.",
  },
  "tube.limit": {
    bm: "Had sebenar: botol berleher sempit berkelakuan lain (udara di leher melantun pada udara di dalam), jadi nadanya tidak mengikut f = v / 4L. Tiupan terlalu kuat melompat ke nada lebih tinggi (3f).",
    en: "Honest limits: a bottle with a narrow neck works differently (the air in the neck bounces on the air inside), so its note does not follow f = v / 4L. Blowing too hard jumps to a higher note (3f).",
  },
  "tube.l": { bm: "Turus udara L (cm)", en: "Air column L (cm)" },
  "tube.d": { bm: "Lebar dalam d (cm)", en: "Inside width d (cm)" },
  "tube.f": { bm: "Frekuensi f (Hz)", en: "Frequency f (Hz)" },
  "tube.use": { bm: "Guna bacaan", en: "Use the reading" },
  "tube.save": { bm: "Simpan cubaan ini", en: "Save this run" },
  "tube.theory": {
    bm: "Teori untuk tiub ini pada {T} °C: f = v / 4(L + 0.3d) ≈ {f} Hz",
    en: "Theory for this tube at {T} °C: f = v / 4(L + 0.3d) ≈ {f} Hz",
  },
  "tube.bad": {
    bm: "Masukkan L (1–200 cm), d (0–20 cm) dan f (50–3000 Hz) dahulu.",
    en: "Type L (1–200 cm), d (0–20 cm) and f (50–3000 Hz) first.",
  },
  "tube.saved": { bm: "Cubaan {n} disimpan. Ubah aras air dan ukur lagi.", en: "Run {n} saved. Change the water level and measure again." },
  "tube.runs": { bm: "Cubaan anda", en: "Your runs" },
  "tube.none": { bm: "Belum ada cubaan.", en: "No runs yet." },
  "tube.th_l": { bm: "L (cm)", en: "L (cm)" },
  "tube.th_f": { bm: "f (Hz)", en: "f (Hz)" },
  "tube.th_v": { bm: "v = 4f(L + 0.3d)", en: "v = 4f(L + 0.3d)" },
  "tube.th_del": { bm: "Padam", en: "Delete" },
  "tube.del": { bm: "Padam cubaan {n}", en: "Delete run {n}" },
  "tube.clear": { bm: "Padam semua cubaan", en: "Clear all runs" },
  "tube.clear_confirm": { bm: "Padam semua cubaan yang disimpan?", en: "Delete all saved runs?" },
  "tube.graph_title": { bm: "Graf: 1/f melawan L", en: "Graph: 1/f against L" },
  "tube.graph_label": { bm: "Graf 1/f melawan L dengan garis lurus terbaik", en: "Graph of 1/f against L with the best straight line" },
  "tube.axis_l": { bm: "L (cm)", en: "L (cm)" },
  "tube.axis_f": { bm: "1/f (ms)", en: "1/f (ms)" },
  "tube.err_need_two": {
    bm: "Simpan cubaan pada dua panjang atau lebih untuk melukis garis.",
    en: "Save runs at two or more lengths to draw the line.",
  },
  "tube.err_spread": {
    bm: "Panjang L perlu berbeza sekurang-kurangnya 5 cm untuk kecerunan yang boleh dipercayai.",
    en: "The lengths L need to differ by at least 5 cm for a reliable slope.",
  },
  "tube.err_slope": {
    bm: "Titik-titik condong ke arah yang salah: tiub yang lebih panjang sepatutnya memberi nada lebih rendah. Semak L dan f.",
    en: "The points slope the wrong way: a longer tube should give a lower note. Check L and f.",
  },
  "tube.result": {
    bm: "Daripada kecerunan: v = 4 ÷ kecerunan = {v} m/s. Teori pada {T} °C: {vt} m/s (beza {diff}). Pembetulan hujung e = {e} cm (teori 0.3d ≈ {et} cm).",
    en: "From the slope: v = 4 ÷ slope = {v} m/s. Theory at {T} °C: {vt} m/s (difference {diff}). End correction e = {e} cm (theory 0.3d ≈ {et} cm).",
  },
  "tube.ctx_runs": { bm: "Cubaan tiub", en: "Tube runs" },
  "tube.ctx_v": { bm: "Laju bunyi daripada graf", en: "Speed of sound from the graph" },
  "tube.ctx_e": { bm: "Pembetulan hujung e daripada graf", en: "End correction e from the graph" },
  "tube.ctx_r2": { bm: "Kelurusan garis (r², 1 = lurus sempurna)", en: "How straight the line is (r², 1 = perfectly straight)" },
  "tube.why": {
    bm: "Kenapa graf? f = v / 4(L + e) bermaksud 1/f = (4/v) × L + 4e/v: garis lurus dengan kecerunan 4/v. Jadi v = 4 ÷ kecerunan. Garis itu juga mencari pembetulan hujung e (udara yang bergetar sedikit melepasi mulut tiub), yang tidak dapat diukur dengan pembaris.",
    en: "Why a graph? f = v / 4(L + e) means 1/f = (4/v) × L + 4e/v: a straight line with slope 4/v. So v = 4 ÷ slope. The line also finds the end correction e (the air vibrating just past the top), which a ruler cannot measure.",
  },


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
