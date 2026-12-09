<script setup lang="ts">
import { getRegisteredFilesSettingsSections } from '../../utils/filesSettingsSectionsRegistry'

const sections = getRegisteredFilesSettingsSections()
</script>

<template>
  <component
    :is="section.component"
    v-for="section in sections"
    :key="section.id"
  />
</template>
