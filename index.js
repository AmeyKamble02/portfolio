const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (!prefersReducedMotion) {
    const revealElements = document.querySelectorAll(".reveal");
    const revealObserver = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add("is-visible");
                    revealObserver.unobserve(entry.target);
                }
            });
        },
        { threshold: 0.16 }
    );

    revealElements.forEach((element) => revealObserver.observe(element));

    const tiltCards = document.querySelectorAll(".tilt-card");
    tiltCards.forEach((card) => {
        card.addEventListener("mousemove", (event) => {
            const rect = card.getBoundingClientRect();
            const x = event.clientX - rect.left;
            const y = event.clientY - rect.top;
            const rotateY = ((x / rect.width) - 0.5) * 10;
            const rotateX = (0.5 - (y / rect.height)) * 10;

            card.style.transform = `perspective(800px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-6px)`;
        });

        card.addEventListener("mouseleave", () => {
            card.style.transform = "";
        });
    });

    const heroScene = document.querySelector(".hero-3d-scene");
    if (heroScene) {
        heroScene.addEventListener("mousemove", (event) => {
            const rect = heroScene.getBoundingClientRect();
            const x = event.clientX - rect.left;
            const y = event.clientY - rect.top;
            const moveX = ((x / rect.width) - 0.5) * 14;
            const moveY = ((y / rect.height) - 0.5) * 14;
            heroScene.style.transform = `perspective(900px) rotateX(${-moveY / 4}deg) rotateY(${moveX / 4}deg)`;
        });

        heroScene.addEventListener("mouseleave", () => {
            heroScene.style.transform = "";
        });
    }
} else {
    document.querySelectorAll(".reveal").forEach((element) => {
        element.classList.add("is-visible");
    });
}

const formConfigs = [
    {
        formId: "project-brief-form",
        statusId: "project-brief-status",
        requestType: "Project Brief",
        loadingText: "Sending project brief...",
        successText: "Project brief sent successfully."
    },
    {
        formId: "custom-task-form",
        statusId: "custom-task-status",
        requestType: "Custom Task Request",
        loadingText: "Sending task request...",
        successText: "Task request sent successfully."
    }
];

for (const config of formConfigs) {
    const form = document.querySelector(`#${config.formId}`);
    const statusEl = document.querySelector(`#${config.statusId}`);

    if (!form) continue;

    form.addEventListener("submit", async (event) => {
        event.preventDefault();

        const submitButton = form.querySelector("button[type='submit']");
        const formData = new FormData(form);
        const fields = {};

        formData.forEach((value, key) => {
            fields[key] = value?.toString().trim() || "";
        });

        try {
            if (submitButton) submitButton.disabled = true;
            if (statusEl) statusEl.textContent = config.loadingText;

            const response = await fetch("/api/task-request", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    requestType: config.requestType,
                    fields
                })
            });

            const result = await response.json();
            if (!response.ok) {
                throw new Error(result?.message || "Failed to send request");
            }

            form.reset();
            if (statusEl) statusEl.textContent = config.successText;
        } catch (error) {
            if (statusEl) {
                statusEl.textContent = error?.message || "Could not send request right now. Please try again.";
            }
            console.error(error);
        } finally {
            if (submitButton) submitButton.disabled = false;
        }
    });
}
