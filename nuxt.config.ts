export default defineNuxtConfig({

	modules: ['@pinia/nuxt', '@nuxtjs/i18n', '@nuxt/ui' , 'nuxt-gtag'],

	compatibilityDate: '2025-07-15',

	devtools: { enabled: false },

	ssr: false,

    css: ['~/assets/css/main.css'],

    app: {
		baseURL: '/fgfactory/',		
        head: {
            link: [
                { rel: 'icon', type: 'image/png', href: '/fgfactory/favicon.png' }
            ]
        }
    },

	nitro: {
		preset: 'github-pages',
		prerender: {
			ignore: ['/index.html']
		}
	},

	i18n: {
		locales: [
			{ code: 'en', file: 'en.json' }
		],
		defaultLocale: 'en'
	},

	gtag: {
		id: 'G-PW9VS80VPN'
	}
})
