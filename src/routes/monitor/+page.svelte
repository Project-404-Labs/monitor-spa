<script lang="ts">
import Gassensor from '#lib/components/Gassensor.svelte';
import Dht from '#lib/components/DHT.svelte';
import SoilSensor from '#lib/components/SoilSensor.svelte';
import Alert from '#lib/components/Alert.svelte';
</script>

<div id="view-environment" class="px-4 sm:px-6 lg:px-8 py-6 max-w-6xl w-full mx-auto flex flex-col gap-2">
    <Gassensor />
    <Dht />
    <SoilSensor />
    <Alert />
</div>