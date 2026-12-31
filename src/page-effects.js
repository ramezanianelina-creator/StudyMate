
/* =========================================
   StudyMate - Page Effects
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    // -------------------------------------
    // About page: prevent reload navigation
    // -------------------------------------

    const navigation = performance.getEntriesByType("navigation")[0];

    if (
        document.body.classList.contains("about-page") &&
        navigation &&
        navigation.type === "reload"
    ) {
        window.location.replace("index.html");
        return;
    }

    // -------------------------------------
    // Library page: prevent reload navigation
    // -------------------------------------

   if (document.body.classList.contains("library-body") && navigation && navigation.type === "reload")  {
        window.location.replace("index.html");
        return;
    }

    // -------------------------------------
    // Pointer background effect
    // -------------------------------------

    if (document.body.classList.contains("about-page") || document.body.classList.contains("library-body")) {
        let animationFrame = null;

        window.addEventListener("pointermove", (event) => {

            if (animationFrame) {
                cancelAnimationFrame(animationFrame);
            }

            animationFrame = requestAnimationFrame(() => {

                const x = (event.clientX / window.innerWidth) * 100;
                const y = (event.clientY / window.innerHeight) * 100;

                document.documentElement.style.setProperty(
                    "--pointer-x",
                    x + "%"
                );

                document.documentElement.style.setProperty(
                    "--pointer-y",
                    y + "%"
                );

            });

        });
    }

});
