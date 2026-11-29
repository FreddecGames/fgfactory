<script setup>

    useHead({

		title: $t('gameName'),

		bodyAttrs: {
            class: "min-h-screen overflow-y-scroll bg-[url('/civfactory/background.jpg')] bg-cover bg-center bg-no-repeat bg-fixed",
        },
    })

</script>

<template>
    <UApp :tooltip="{ delayDuration: 0 }">
        <NuxtLayout>
            <NuxtPage />
        </NuxtLayout>
    </UApp>
</template>