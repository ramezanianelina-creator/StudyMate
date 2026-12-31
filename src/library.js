/* StudyMate Study Library
   Articles are short summaries written for this project.
   Use the source links at the end of each article to read the original research.
*/

const articles = [
    {
        id: "active-recall",
        title: "یادگیری فعال؛ فقط دوباره‌خوانی نکن!",
        subtitle: "چطور با سؤال پرسیدن از خودت، یادگیری را عمیق‌تر کنی؟",
        category: "study",
        categoryLabel: "روش مطالعه",
        icon: "🧠",
        minutes: 4,
        intro: "وقتی یک مبحث را می‌خوانی، ممکن است متن آشنا به نظر برسد؛ اما آشنا بودن با توانایی توضیح دادن آن یکی نیست. یادآوری فعال یعنی کتاب را ببندی و تلاش کنی نکات را بدون نگاه کردن به متن به خاطر بیاوری.",
        sections: [
            ["روش را چطور اجرا کنی؟", "بعد از خواندن یک بخش کوتاه، کتاب را ببند و سه تا پنج سؤال درباره آن بنویس. سپس پاسخ‌ها را از حافظه بگو یا روی کاغذ بنویس. در پایان، پاسخ‌ها را با منبع مقایسه کن و جاهایی را که اشتباه بوده اصلاح کن."],
            ["چرا مفید است؟", "پژوهش‌های منتشرشده در مجله Science نشان داده‌اند که تمرین بازیابی اطلاعات می‌تواند به یادگیری مفهومی و ماندگاری اطلاعات کمک کند. بنابراین، بخشی از زمان مطالعه را به پاسخ دادن، حل تمرین و توضیح دادن مطالب اختصاص بده."],
            ["یک تمرین کوچک", "بعد از هر ۲۰ تا ۳۰ دقیقه مطالعه، صفحه را ببند و در چند جمله بنویس چه چیزی یاد گرفتی. لازم نیست پاسخ‌ها کامل باشند؛ بررسی و اصلاح اشتباه‌ها بخشی از فرایند یادگیری است."]
        ],
        takeaways: [
            "بعد از مطالعه، از حافظه‌ات اطلاعات را بازیابی کن.",
            "از خودت سؤال بساز یا بدون نگاه کردن، مطلب را توضیح بده.",
            "پاسخ‌ها را بررسی کن و اشتباه‌ها را اصلاح کن."
        ],
        source: "Karpicke & Blunt (2011), Science",
        sourceUrl: "https://pubmed.ncbi.nlm.nih.gov/21252317/"
    },

    {
        id: "spaced-learning",
        title: "چرا بهتر است مطالعه را در چند روز پخش کنی؟",
        subtitle: "مرور فاصله‌دار به جای فشرده‌خوانی در یک نوبت",
        category: "study",
        categoryLabel: "روش مطالعه",
        icon: "🗓️",
        minutes: 4,
        intro: "به جای اینکه تمام مرور یک درس را به یک شب موکول کنی، می‌توانی آن را در چند نوبت کوتاه‌تر پخش کنی. به این روش، تمرین فاصله‌دار یا Spaced Practice گفته می‌شود.",
        sections: [
            ["از کجا شروع کنی؟", "پس از یادگیری یک موضوع، زمانی برای مرور دوباره در روزهای بعد در نظر بگیر. برای مثال، یک مرور کوتاه فردای مطالعه و مرور دیگری چند روز بعد می‌تواند نقطه شروعی ساده باشد. فاصله مناسب به دشواری موضوع و زمانی که تا آزمون داری بستگی دارد."],
            ["مرور را فعال نگه دار", "در هر نوبت فقط متن را از ابتدا نخوان. ابتدا سعی کن نکات را از حافظه به یاد بیاوری، مسئله حل کنی یا برای خودت توضیح بدهی؛ سپس به جزوه برگرد و پاسخ را بررسی کن."],
            ["نکته مهم", "مرور فاصله‌دار یک برنامه یکسان و جادویی برای همه درس‌ها نیست. آن را با حجم درس، زمان در دسترس و میزان تسلط خودت تنظیم کن."]
        ],
        takeaways: [
            "مرور را به چند نوبت در روزهای مختلف تقسیم کن.",
            "هر بار بازیابی فعال را با مرور ترکیب کن.",
            "فاصله‌ها را با توجه به موضوع و میزان تسلط تنظیم کن."
        ],
        source: "Carpenter, Pan & Butler (2022), Nature Reviews Psychology",
        sourceUrl: "https://www.nature.com/articles/s44159-022-00089-1"
    },

    {
        id: "pomodoro",
        title: "پومودورو؛ زمانت را به بخش‌های کوچک تقسیم کن",
        subtitle: "یک چارچوب ساده برای شروع و مدیریت وقفه‌ها",
        category: "focus",
        categoryLabel: "تمرکز و بهره‌وری",
        icon: "⏱️",
        minutes: 3,
        intro: "تکنیک پومودورو یک روش مدیریت زمان است که کار را به بازه‌های تمرکز و استراحت کوتاه تقسیم می‌کند. الگوی شناخته‌شده آن معمولاً ۲۵ دقیقه کار و ۵ دقیقه استراحت است؛ اما این عدد قانون علمی ثابت یا مناسب همه افراد نیست.",
        sections: [
            ["چطور امتحانش کنی؟", "یک کار مشخص و کوچک انتخاب کن؛ مثلاً حل پنج مسئله یا خواندن چند صفحه. تایمر را برای یک بازه تمرکز تنظیم کن و تا پایان آن فقط روی همان کار بمان. بعد استراحت کوتاهی داشته باش."],
            ["بازه مناسب خودت را پیدا کن", "اگر ۲۵ دقیقه برای شروع طولانی است، با بازه کوتاه‌تری شروع کن. برای مسئله‌های پیچیده ممکن است بازه طولانی‌تری مناسب باشد. هدف، ساختن ریتمی قابل ادامه است، نه پایبندی سخت‌گیرانه به یک عدد."],
            ["استراحت واقعاً استراحت باشد", "در فاصله بین بازه‌ها کمی از میز فاصله بگیر، آب بنوش یا حرکت سبکی انجام بده. اگر هنوز وسط یک مسئله مهم هستی، می‌توانی پایان بازه را به نقطه توقف طبیعی کار منتقل کنی."]
        ],
        takeaways: [
            "هر بازه را با یک هدف روشن شروع کن.",
            "زمان تمرکز و استراحت را متناسب با خودت تنظیم کن.",
            "پومودورو ابزار مدیریت زمان است، نه تضمین افزایش نمره یا تمرکز."
        ],
        source: "The Pomodoro Technique — official method overview",
        sourceUrl: "https://www.pomodorotechnique.com/"
    },

    {
        id: "digital-focus",
        title: "اعلان‌های گوشی چطور تمرکز را قطع می‌کنند؟",
        subtitle: "کم کردن وقفه‌های دیجیتال هنگام درس خواندن",
        category: "focus",
        categoryLabel: "تمرکز و بهره‌وری",
        icon: "📵",
        minutes: 4,
        intro: "برای پرت شدن حواس همیشه لازم نیست گوشی را برداری. حتی یک اعلان کوتاه می‌تواند توجه را از کاری که انجام می‌دهی منحرف کند و برگشتن به همان نقطه را دشوارتر کند.",
        sections: [
            ["پژوهش‌ها چه می‌گویند؟", "در یک پژوهش منتشرشده در Journal of Experimental Psychology، دریافت اعلان تلفن همراه حتی بدون تعامل مستقیم با گوشی، عملکرد افراد را در یک تکلیف نیازمند توجه مختل کرد."],
            ["محیط مطالعه را آماده کن", "پیش از شروع، اعلان‌های غیرضروری را بی‌صدا کن و گوشی را دور از میدان دید قرار بده. اگر برای درس به گوشی نیاز داری، فقط برنامه یا صفحه موردنیاز را باز نگه دار."],
            ["زمان مشخصی برای بررسی پیام‌ها داشته باش", "به جای چک کردن پیوسته اعلان‌ها، در زمان استراحت یا پس از پایان یک بخش مطالعه پیام‌ها را بررسی کن. اگر منتظر پیام مهمی هستی، تنظیمات اعلان را طوری انتخاب کن که فقط موارد ضروری به تو اطلاع داده شوند."]
        ],
        takeaways: [
            "اعلان‌ها را در زمان تمرکز محدود کن.",
            "گوشی را در صورت امکان از میدان دید دور بگذار.",
            "برای بررسی پیام‌ها زمان مشخصی در نظر بگیر."
        ],
        source: "Stothart, Mitchum & Yehnert (2015), Journal of Experimental Psychology",
        sourceUrl: "https://pubmed.ncbi.nlm.nih.gov/26121498/"
    },

    {
        id: "sleep-memory",
        title: "خواب چه نقشی در یادگیری و حافظه دارد؟",
        subtitle: "چرا استراحت بخشی از برنامه مطالعه است",
        category: "wellbeing",
        categoryLabel: "سلامت و یادگیری",
        icon: "🌙",
        minutes: 3,
        intro: "یادگیری فقط به زمانی که کتاب باز است محدود نمی‌شود. خواب و استراحت کافی به عملکرد روزانه کمک می‌کنند و پژوهش‌ها ارتباطی میان خواب پس از یادگیری و یادآوری اطلاعات گزارش کرده‌اند.",
        sections: [
            ["ارتباط خواب و حافظه", "یک مطالعه منتشرشده در Learning & Memory روی یادگیری واژگان در دانش‌آموزان نشان داد خواب پس از یادگیری می‌تواند به یادآوری بهتر کمک کند. این نتیجه به معنی آن نیست که یک شب خواب به تنهایی جای تمرین و مرور را می‌گیرد."],
            ["چه کاری می‌توانی انجام بدهی؟", "سعی کن ساعت خواب و بیداری نسبتاً منظمی داشته باشی و برای تمام کردن یک برنامه مطالعاتی، استراحت را دائماً عقب نیندازی. اگر خسته‌ای، یک استراحت مناسب می‌تواند از ادامه دادنِ بی‌تمرکز مفیدتر باشد."],
            ["تعادل را حفظ کن", "برنامه خوب، برنامه‌ای نیست که تمام ساعات روز را پر کند. زمان استراحت، فعالیت روزانه و خواب را هم در برنامه‌ات جا بده."]
        ],
        takeaways: [
            "خواب را بخشی از برنامه یادگیری بدان.",
            "مرور و تمرین همچنان ضروری‌اند.",
            "برای استراحت و خواب منظم جا باز کن."
        ],
        source: "Gais, Lucas & Born (2006), Learning & Memory",
        sourceUrl: "https://pubmed.ncbi.nlm.nih.gov/16741280/"
    },

    {
        id: "hydration",
        title: "آب‌رسانی و تغذیه متعادل در روزهای مطالعه",
        subtitle: "چند عادت ساده برای مراقبت از انرژی روزانه",
        category: "wellbeing",
        categoryLabel: "سلامت و یادگیری",
        icon: "🥛",
        minutes: 3,
        intro: "وقتی مشغول مطالعه‌ای، ممکن است نوشیدن آب یا خوردن وعده‌های معمول را فراموش کنی. مراقبت از نیازهای پایه بدن بخشی از یک برنامه قابل‌دوام است؛ قرار نیست خوراکی خاصی معجزه کند یا جای خواب و روش مطالعه را بگیرد.",
        sections: [
            ["آب را در دسترس بگذار", "یک لیوان یا بطری آب کنار محل مطالعه قرار بده تا نوشیدن آب را به یاد داشته باشی. نیاز افراد به مایعات یکسان نیست و به شرایط، فعالیت و محیط بستگی دارد؛ به نشانه‌های بدن و توصیه‌های متخصصان سلامت توجه کن."],
            ["وعده‌ها را حذف نکن", "وعده‌های غذایی متعادل و منظم می‌توانند به تأمین انرژی روزانه کمک کنند. لازم نیست برای درس خواندن رژیم خاص یا محدودکننده‌ای دنبال کنی."],
            ["از توصیه‌های جادویی دوری کن", "هیچ خوراکی یا نوشیدنی واحدی تضمین نمی‌کند که تمرکز یا نمره‌ات بهتر شود. الگوی کلی تغذیه، خواب، استراحت و شرایط فردی اهمیت دارند."]
        ],
        takeaways: [
            "آب را در دسترس نگه دار.",
            "وعده‌های غذایی معمول و متعادل را حذف نکن.",
            "به وعده‌های معجزه‌آسا یا رژیم‌های محدودکننده اعتماد نکن."
        ],
        source: "Harvard T.H. Chan School of Public Health — The Importance of Hydration",
        sourceUrl: "https://hsph.harvard.edu/news/the-importance-of-hydration/"
    }
];


// ------------------------------------
// DOM ELEMENTS
// ------------------------------------

const grid = document.getElementById("articleGrid");
const searchInput = document.getElementById("articleSearch");
const filters = document.getElementById("categoryFilters");
const countLabel = document.getElementById("articleCount");
const emptyState = document.getElementById("emptyState");
const reader = document.getElementById("articleReader");
const readerContent = document.getElementById("readerContent");
const readerBack = document.getElementById("readerBack");

let activeCategory = "all";
let searchTerm = "";


// ------------------------------------
// SECURITY / STORAGE HELPERS
// ------------------------------------

function safeText(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}
function handleLibraryImageErrors(container) {
    if (!container) return;

    container.querySelectorAll("img").forEach(image => {
        image.addEventListener("error", () => {
            image.hidden = true;
        }, { once: true });
    });
}
function getSaved(key) {
    try {
        return JSON.parse(localStorage.getItem(key) || "[]");
    } catch {
        return [];
    }
}

function setSaved(key, values) {
    try {
        localStorage.setItem(key, JSON.stringify(values));
    } catch (error) {
        console.error("Could not save library data:", error);
    }
}

function isBookmarked(id) {
    return getSaved("studymate-library-bookmarks").includes(id);
}


// ------------------------------------
// RENDER ARTICLE CARDS
// ------------------------------------

function renderArticles() {
    if (!grid || !countLabel || !emptyState) return;

    const filtered = articles.filter(article => {
        const categoryMatch =
            activeCategory === "all" ||
            article.category === activeCategory;

        const haystack = (
            article.title + " " +
            article.subtitle + " " +
            article.categoryLabel
        ).toLowerCase();

        return categoryMatch && haystack.includes(searchTerm);
    });

    countLabel.textContent = `${filtered.length} مقاله`;

    emptyState.hidden = filtered.length !== 0;

    grid.innerHTML = filtered.map(article => `
        <article
    class="library-card"
    data-card-read="${article.id}"
    tabindex="0"
    aria-label="خواندن مقاله ${safeText(article.title)}"
>

            <div class="library-card-art">
    <img
    src="/src/assets/library/${article.id}.jpg"
    alt="${safeText(article.title)}"
    loading="lazy"
>
    <small>${safeText(article.categoryLabel)}</small>
</div>

            <div class="library-card-body">

                <div class="library-card-meta">
                    <span>${article.minutes} دقیقه مطالعه</span>
                    <span>•</span>
                    <span>
                        ${isBookmarked(article.id) ? "ذخیره‌شده" : "مقاله کوتاه"}
                    </span>
                </div>

                <h3>${safeText(article.title)}</h3>

                <p>${safeText(article.subtitle)}</p>

                <div class="library-card-actions">

                    <button
                        type="button"
                        class="library-read-btn"
                        data-read="${article.id}">
                        خواندن مقاله ←
                    </button>

                    <button
                        type="button"
                        class="library-bookmark-btn ${isBookmarked(article.id) ? "saved" : ""}"
                        data-bookmark="${article.id}"
                        aria-label="ذخیره مقاله">
                        ${isBookmarked(article.id) ? "♥" : "♡"}
                    </button>

                </div>

            </div>
        </article>
    `).join("");
        handleLibraryImageErrors(grid);
}


// ------------------------------------
// OPEN ARTICLE
// ------------------------------------

function openArticle(id) {
    const article = articles.find(item => item.id === id);

    if (!article || !grid || !reader || !readerContent) return;

    grid.hidden = true;

    const toolbar = document.querySelector(".library-toolbar");
    const resultsHeading = document.querySelector(".library-results-heading");

    if (toolbar) toolbar.hidden = true;
    if (resultsHeading) resultsHeading.hidden = true;

    if (emptyState) emptyState.hidden = true;

    reader.hidden = false;

    readerContent.innerHTML = `

        <div class="reader-hero-art">
    <img
    src="/src/assets/library/${article.id}.jpg"
    alt="${safeText(article.title)}"
    
</div>

        <span class="library-feature-category">
            ${safeText(article.categoryLabel)}
        </span>

        <h1>${safeText(article.title)}</h1>

        <p class="reader-subtitle">
            ${safeText(article.subtitle)}
        </p>

        <div class="reader-meta">
            <span>⏱ ${article.minutes} دقیقه مطالعه</span>
            <span>·</span>
            <span>StudyMate Editorial</span>
        </div>

        <p class="reader-intro">
            ${safeText(article.intro)}
        </p>

        ${article.sections.map(([heading, body]) => `
            <section class="reader-section">
                <h2>${safeText(heading)}</h2>
                <p>${safeText(body)}</p>
            </section>
        `).join("")}

        <section class="reader-takeaways">

            <h2>نکته‌هایی که یادت بماند</h2>

            <ul>
                ${article.takeaways.map(item => `
                    <li>${safeText(item)}</li>
                `).join("")}
            </ul>

        </section>

        <div class="reader-source">

            <strong>منبع و مطالعه بیشتر</strong>

            <p>${safeText(article.source)}</p>

            <a
                href="${article.sourceUrl}"
                target="_blank"
                rel="noopener noreferrer">
                مشاهده منبع اصلی ↗
            </a>

        </div>

        <button
            type="button"
            class="reader-save-btn ${isBookmarked(article.id) ? "saved" : ""}"
            data-bookmark="${article.id}">

            ${isBookmarked(article.id)
                ? "♥ ذخیره‌شده در علاقه‌مندی‌ها"
                : "♡ ذخیره در علاقه‌مندی‌ها"}

        </button>

    `;
    handleLibraryImageErrors(readerContent);
    history.replaceState(
        null,
        "",
        `?article=${encodeURIComponent(article.id)}`
    );

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}


// ------------------------------------
// CLOSE ARTICLE
// ------------------------------------

function closeArticle() {
    if (!reader || !grid) return;

    reader.hidden = true;
    grid.hidden = false;

    const toolbar = document.querySelector(".library-toolbar");
    const resultsHeading = document.querySelector(".library-results-heading");

    if (toolbar) toolbar.hidden = false;
    if (resultsHeading) resultsHeading.hidden = false;

    history.replaceState(null, "", "library.html");

    renderArticles();
}


// ------------------------------------
// CATEGORY FILTERS
// ------------------------------------

if (filters) {
    filters.addEventListener("click", event => {

        const button = event.target.closest("[data-category]");

        if (!button) return;

        activeCategory = button.dataset.category;

        filters.querySelectorAll(".library-filter").forEach(item => {
            item.classList.toggle("active", item === button);
        });

        renderArticles();
    });
}


// ------------------------------------
// SEARCH
// ------------------------------------

if (searchInput) {
    searchInput.addEventListener("input", () => {

        searchTerm = searchInput.value.trim().toLowerCase();

        renderArticles();

    });
}


// ------------------------------------
// BOOKMARK HELPER
// ------------------------------------

function toggleBookmark(id) {

    const saved = getSaved("studymate-library-bookmarks");

    const updated = saved.includes(id)
        ? saved.filter(item => item !== id)
        : [...saved, id];

    setSaved("studymate-library-bookmarks", updated);
}

// ------------------------------------
// ARTICLE GRID CLICK EVENTS
// ------------------------------------

if (grid) {

    grid.addEventListener("click", event => {

        // دکمه ذخیره باید مستقل عمل کند
        const bookmarkButton = event.target.closest("[data-bookmark]");

        if (bookmarkButton) {

            const id = bookmarkButton.dataset.bookmark;

            toggleBookmark(id);

            renderArticles();

            return;
        }

        // دکمه خواندن مقاله
        const readButton = event.target.closest("[data-read]");

        if (readButton) {
            openArticle(readButton.dataset.read);
            return;
        }

        // کلیک روی هر قسمت دیگر کارت
        const articleCard = event.target.closest("[data-card-read]");

        if (articleCard) {
            openArticle(articleCard.dataset.cardRead);
        }

    });


    // پشتیبانی از صفحه‌کلید
    grid.addEventListener("keydown", event => {

        const articleCard = event.target.closest("[data-card-read]");

        if (!articleCard || event.target !== articleCard) return;

        if (event.key === "Enter" || event.key === " ") {

            event.preventDefault();

            openArticle(articleCard.dataset.cardRead);
        }

    });

}


// ------------------------------------
// READER BOOKMARK EVENT
// ------------------------------------

if (readerContent) {
    readerContent.addEventListener("click", event => {

        const button = event.target.closest("[data-bookmark]");

        if (!button) return;

        const id = button.dataset.bookmark;

        toggleBookmark(id);

        openArticle(id);

    });
}


// ------------------------------------
// BACK BUTTON
// ------------------------------------

if (readerBack) {
    readerBack.addEventListener("click", closeArticle);
}


// ------------------------------------
// INITIALIZE LIBRARY
// ------------------------------------

renderArticles();

const initialArticle =
    new URLSearchParams(window.location.search).get("article");

if (initialArticle) {
    openArticle(initialArticle);
}