
(function () {
    const slides = [
        {
            id: "active-recall",
            icon: "🧠",
            category: "STUDY TECHNIQUES",
            title: "یادگیری فعال؛ فقط دوباره‌خوانی نکن!",
            description: "با چند پرسش از خودت، اطلاعات را فعالانه از حافظه بازیابی کن.",
            time: "۴ دقیقه مطالعه"
        },
        {
            id: "spaced-learning",
            icon: "🗓️",
            category: "STUDY TECHNIQUES",
            title: "چرا بهتر است مطالعه را در چند روز پخش کنی؟",
            description: "مرور فاصله‌دار به جای فشرده‌خوانی در یک نوبت.",
            time: "۴ دقیقه مطالعه"
        },
        {
            id: "pomodoro",
            icon: "⏱️",
            category: "FOCUS & PRODUCTIVITY",
            title: "پومودورو؛ زمانت را به بخش‌های کوچک تقسیم کن",
            description: "یک روش ساده برای ساختن بازه‌های تمرکز و استراحت.",
            time: "۳ دقیقه مطالعه"
        },
        {
            id: "digital-focus",
            icon: "📵",
            category: "DIGITAL WELLBEING",
            title: "اعلان‌ها چطور تمرکز را قطع می‌کنند؟",
            description: "چند تغییر کوچک برای کمتر شدن وقفه‌های دیجیتال.",
            time: "۴ دقیقه مطالعه"
        },
        {
            id: "sleep-memory",
            icon: "🌙",
            category: "SLEEP & LEARNING",
            title: "خواب چه نقشی در یادگیری دارد؟",
            description: "نگاهی کوتاه به ارتباط خواب و به‌خاطر سپردن اطلاعات.",
            time: "۳ دقیقه مطالعه"
        },
        {
            id: "hydration",
            icon: "🥛",
            category: "HEALTH & LEARNING",
            title: "آب‌رسانی و تغذیه متعادل در روزهای مطالعه",
            description: "عادت‌های ساده برای مراقبت از انرژی روزانه.",
            time: "۳ دقیقه مطالعه"
        }
    ];

    const get = id => document.getElementById(id);

    const slider = document.querySelector(".library-slider");
    const art = get("libraryFeatureArt");
    const category = get("libraryFeatureCategory");
    const title = get("libraryFeatureTitle");
    const description = get("libraryFeatureDescription");
    const time = get("libraryFeatureTime");
    const link = get("libraryFeatureLink");
    const dots = get("librarySliderDots");
    const prev = get("libraryPrev");
    const next = get("libraryNext");

    if (!slider || !art || !title || !description ||
        !category || !time || !link || !dots || !prev || !next) {
        return;
    }

    let current = 0;
    let autoSlideTimer = null;
    let animationTimer = null;

    const animatedElements = [
        art, category, title, description, time, link
    ];

    function render() {
        const item = slides[current];

        art.replaceChildren();

        const img = document.createElement("img");
        img.src = `/src/assets/library/${item.id}.jpg`;
        img.alt = item.title;

        img.style.cssText =
            "display:block;width:100%;height:100%;min-height:120px;object-fit:cover;border-radius:13px;";

        img.addEventListener("error", () => {
            img.remove();
            art.textContent = item.icon;
        }, { once: true });

        art.appendChild(img);

        category.textContent = item.category;
        title.textContent = item.title;
        description.textContent = item.description;
        time.textContent = item.time;

        link.href = "library.html?article=" +
            encodeURIComponent(item.id);

        dots.replaceChildren();

        slides.forEach((slide, index) => {
            const dot = document.createElement("button");

            dot.type = "button";
            dot.className = "library-dot" +
                (index === current ? " active" : "");

            dot.setAttribute(
                "aria-label",
                "نمایش مقاله " + (index + 1)
            );

            dot.addEventListener("click", () => {
                changeSlide(index, index > current ? 1 : -1);
                restartAutoSlide();
            });

            dots.appendChild(dot);
        });
    }

    function changeSlide(newIndex, direction = 1) {
        if (newIndex === current) return;

        clearTimeout(animationTimer);

        animatedElements.forEach(element => {
            element.classList.add("library-slide-changing");

            element.style.setProperty(
                "--slide-distance",
                direction > 0 ? "-25px" : "25px"
            );
        });

        animationTimer = setTimeout(() => {
            current = newIndex;
            render();

            requestAnimationFrame(() => {
                animatedElements.forEach(element => {
                    element.classList.remove("library-slide-changing");
                    element.style.removeProperty("--slide-distance");
                });
            });
        }, 250);
    }

    function showNext() {
        changeSlide((current + 1) % slides.length, 1);
    }

    function showPrevious() {
        changeSlide(
            (current - 1 + slides.length) % slides.length,
            -1
        );
    }

    function stopAutoSlide() {
        clearInterval(autoSlideTimer);
        autoSlideTimer = null;
    }

    function startAutoSlide() {
        stopAutoSlide();

        autoSlideTimer = setInterval(() => {
            showNext();
        }, 3000);
    }

    function restartAutoSlide() {
        startAutoSlide();
    }

    next.addEventListener("click", () => {
        showNext();
        restartAutoSlide();
    });

    prev.addEventListener("click", () => {
        showPrevious();
        restartAutoSlide();
    });

    slider.addEventListener("mouseenter", stopAutoSlide);
    slider.addEventListener("mouseleave", startAutoSlide);

    render();
    startAutoSlide();
})();
