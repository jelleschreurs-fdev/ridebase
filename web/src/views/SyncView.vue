<script setup>
import DiffSection from '../components/DiffSection.vue'
import MergeBar from '../components/MergeBar.vue'
import SecurityCard from '../components/SecurityCard.vue'
import PeriodPicker from '../components/PeriodPicker.vue'
</script>

<template>
  <div class="page-head"><h1>Sync</h1><div class="ph-side"><p class="desc">MyWhoosh en losse FIT-bestanden naast Garmin Connect</p><PeriodPicker /></div></div>
  <DiffSection />
  <SecurityCard />
  <MergeBar />
</template>
