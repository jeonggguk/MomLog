<script setup>
defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
  image: { type: String, required: true },
})
</script>

<template>
  <div class="form-card-head">
    <!-- 임시 그림이다. assets/placeholders의 같은 파일을 바꾸면 이 자리가 교체된다. -->
    <img class="form-art" :src="image" alt="" width="32" height="32" />
    <div>
      <h2>{{ title }}</h2>
      <p v-if="subtitle" class="subtle">{{ subtitle }}</p>
    </div>
  </div>
</template>
