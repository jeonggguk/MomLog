<script setup>
defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, required: true },
  image: { type: String, required: true },
})
</script>

<template>
  <div class="form-card-head">
    <div>
      <h2>{{ title }}</h2>
      <p class="subtle">{{ subtitle }}</p>
    </div>
    <!-- 임시 그림이다. assets/placeholders의 같은 파일을 바꾸면 이 자리가 교체된다. -->
    <img class="form-art" :src="image" alt="" width="88" height="88" />
  </div>
</template>
