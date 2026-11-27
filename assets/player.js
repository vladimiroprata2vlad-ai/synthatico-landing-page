/* Player inline: o vídeo toca dentro do card ou do painel, sem modal e sem nova aba. */
(() => {
    const STARTED = 'is-playing';

    const isFile = (url) => /\.(mp4|webm|ogg)$/i.test(url.pathname);

    /* Aceita link do YouTube, Vimeo, embed ou arquivo de vídeo */
    function toEmbed(raw) {
        try {
            const url = new URL(raw, window.location.href);
            const host = url.hostname.replace(/^www\./, '');

            if (host === 'youtu.be') {
                const id = url.pathname.split('/').filter(Boolean)[0];
                if (id) return 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0&playsinline=1';
            }

            if (host.endsWith('youtube.com')) {
                const id = url.searchParams.get('v');
                if (id) return 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0&playsinline=1';
                url.searchParams.set('autoplay', '1');
                url.searchParams.set('rel', '0');
                return url.href;
            }

            if (host.endsWith('vimeo.com')) {
                const id = url.pathname.split('/').filter(Boolean)[0];
                if (/^\d+$/.test(id || '')) return 'https://player.vimeo.com/video/' + id + '?autoplay=1';
            }

            url.searchParams.set('autoplay', '1');
            return url.href;
        } catch (error) {
            return raw;
        }
    }

    function renderVideo(src, title, holder) {
        holder.replaceChildren();

        let file = false;
        try {
            file = isFile(new URL(src, window.location.href));
        } catch (error) {
            file = false;
        }

        if (file) {
            const video = document.createElement('video');
            video.src = src;
            video.controls = true;
            video.autoplay = true;
            video.muted = true;
            video.loop = true;
            video.playsInline = true;
            holder.appendChild(video);
            return;
        }

        const iframe = document.createElement('iframe');
        iframe.src = toEmbed(src);
        iframe.title = title;
        iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
        iframe.allowFullscreen = true;
        holder.appendChild(iframe);
    }

    const playerOf = (element) => element.closest('[data-player]');

    function stop(player) {
        if (!player) return;
        player.classList.remove(STARTED);
        const holder = player.querySelector('[data-video-holder]');
        if (holder) holder.replaceChildren();
    }

    function play(player) {
        if (!player) return;
        const src = player.dataset.video;
        if (!src) return;

        document.querySelectorAll('.' + STARTED).forEach((other) => {
            if (other !== player) stop(other);
        });

        const holder = player.querySelector('[data-video-holder]');
        if (!holder) return;

        renderVideo(src, player.dataset.title || 'Vídeo', holder);
        player.classList.add(STARTED);

        const stopButton = player.querySelector('[data-stop]');
        if (stopButton) stopButton.focus({ preventScroll: true });
    }

    document.querySelectorAll('[data-play]').forEach((button) => {
        button.addEventListener('click', () => play(playerOf(button)));
    });

    /* Reprodução automática (sem áudio) dos cards marcados com data-autoplay */
    window.addEventListener('DOMContentLoaded', () => {
        document.querySelectorAll('[data-player][data-autoplay]').forEach((player) => {
            setTimeout(() => play(player), 0);
        });
    });

    document.querySelectorAll('[data-stop]').forEach((button) => {
        button.addEventListener('click', () => {
            const player = playerOf(button);
            stop(player);
            const playButton = player && player.querySelector('[data-play]');
            if (playButton) playButton.focus({ preventScroll: true });
        });
    });

    document.addEventListener('keydown', (event) => {
        if (event.key !== 'Escape') return;
        const playing = document.querySelector('.' + STARTED);
        if (!playing) return;

        stop(playing);
        const playButton = playing.querySelector('[data-play]');
        if (playButton) playButton.focus({ preventScroll: true });
    });
})();
