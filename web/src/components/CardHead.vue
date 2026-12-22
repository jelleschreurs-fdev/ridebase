<script setup>
// Kop van een kaart of kaartdeel: titel links, korte toelichting rechts.
// `hid` wordt de id van de h2, zodat de sectie er met aria-labelledby naar kan verwijzen.
defineProps({ title: { type: String, required: true }, sub: { type: String, default: '' }, hid: { type: String, default: null } })
</script>

<template>
  <div class="card-head"><h2 :id="hid">{{ title }}</h2><span v-if="sub || $slots.default" class="sub"><slot>{{ sub }}</slot></span></div>
</template>
