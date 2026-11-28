// Login independiente del panel (login.html).
// No carga el asistente 3D: el asistente solo existe en admin.html (autenticado)
// y en public.html (link público de la tienda).
(function () {
    const DEFAULT_NEXT = 'admin.html';
    const LEGACY_DOMAINS = ['@tcgdual.com', '@vikingtcg.xyz', '@vikingtcg.com'];

    function safeNext() {
        const raw = new URLSearchParams(window.location.search).get('next');
        if (!raw) return DEFAULT_NEXT;
        if (/^[a-z][a-z0-9+.-]*:/i.test(raw) || raw.startsWith('//')) return DEFAULT_NEXT;
        if (!/\.html(?:[?#]|$)/i.test(raw)) return DEFAULT_NEXT;
        return raw;
    }

    const nextUrl = safeNext();
    const $form = $('#login-form');
    const $button = $('#btn-login');
    const $error = $('#login-error');

    function showError(message) {
        $error.text(message).show();
    }

    function clearError() {
        $error.text('').hide();
    }

    async function resolveEmails(userInput) {
        if (userInput.includes('@')) return [userInput];
        try {
            const { data } = await _supabase.rpc('get_login_email', { p_identifier: userInput });
            if (data) return [data];
        } catch (e) {
            // Si la RPC no existe o falla, se prueban los dominios históricos.
        }
        return LEGACY_DOMAINS.map(domain => `${userInput}${domain}`);
    }

    async function signIn(userInput, password) {
        const emails = await resolveEmails(userInput);
        let lastError = null;
        for (const email of emails) {
            const { data, error } = await _supabase.auth.signInWithPassword({ email, password });
            if (!error) return data;
            lastError = error;
            if (userInput.includes('@')) break;
        }
        throw lastError || new Error('No se pudo iniciar sesión.');
    }

    async function redirectIfSignedIn() {
        try {
            const { data: { session } } = await _supabase.auth.getSession();
            if (session) window.location.replace(nextUrl);
        } catch (e) {
            // Sin sesión: se muestra el formulario.
        }
    }

    async function handleLogin(event) {
        event.preventDefault();
        clearError();

        const userInput = $('#login-username').val().trim();
        const password = $('#login-password').val();

        if (!userInput || !password) {
            showError('Por favor, completa todos los campos.');
            return;
        }

        $button.prop('disabled', true).text('Entrando...');

        try {
            const data = await signIn(userInput, password);
            const { data: profile } = await _supabase
                .from('usuarios')
                .select('*')
                .eq('id', data.user.id)
                .maybeSingle();

            const sessionUser = profile || {
                id: data.user.id,
                username: data.user.email,
                is_store: false,
                role: 'user'
            };
            localStorage.setItem('tcg_session', JSON.stringify(sessionUser));
            if (data.session && data.session.access_token) {
                localStorage.setItem('viking_auth_tokens', JSON.stringify({
                    access_token: data.session.access_token,
                    refresh_token: data.session.refresh_token || ''
                }));
            }
            window.location.replace(nextUrl);
        } catch (error) {
            showError('Error al iniciar sesión: ' + (error && error.message ? error.message : 'credenciales incorrectas.'));
            $button.prop('disabled', false).text('Entrar');
        }
    }

    async function handleForgotPassword() {
        const result = await Swal.fire({
            title: 'Restablecer contraseña',
            input: 'text',
            inputLabel: 'Usuario o correo electrónico',
            inputPlaceholder: 'Tu nombre de usuario',
            showCancelButton: true,
            confirmButtonText: 'Enviar enlace',
            cancelButtonText: 'Cancelar',
            inputValidator: value => (!value || !value.trim()) ? 'Escribe tu usuario o correo.' : null
        });
        if (!result.isConfirmed) return;

        const input = result.value.trim();
        const emails = await resolveEmails(input);
        const { error } = await _supabase.auth.resetPasswordForEmail(emails[0], {
            redirectTo: new URL('reset-password.html', window.location.href).href
        });

        if (error) {
            Swal.fire('Error', 'No se pudo enviar el correo de restablecimiento: ' + error.message, 'error');
            return;
        }
        Swal.fire('Correo enviado', 'Revisa tu bandeja de entrada para restablecer tu contraseña.', 'success');
    }

    function togglePassword() {
        const input = document.getElementById('login-password');
        const icon = document.getElementById('toggle-password');
        if (input.type === 'password') {
            input.type = 'text';
            icon.classList.replace('fa-eye', 'fa-eye-slash');
            icon.setAttribute('aria-label', 'Ocultar contraseña');
        } else {
            input.type = 'password';
            icon.classList.replace('fa-eye-slash', 'fa-eye');
            icon.setAttribute('aria-label', 'Mostrar contraseña');
        }
    }

    $(function () {
        $form.on('submit', handleLogin);
        $('#link-forgot').on('click', function (event) {
            event.preventDefault();
            handleForgotPassword();
        });
        $('#toggle-password').on('click', togglePassword).on('keydown', function (event) {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                togglePassword();
            }
        });
        $('#login-username, #login-password').on('input', clearError);

        redirectIfSignedIn();
    });
})();
