<script>
    import { onMount } from 'svelte';
    import { goto } from '$app/navigation';

    onMount(() => {
        if (!localStorage.getItem('token')) {
            goto('monitor-spa/monitor', { replaceState: true });
        }
    });
</script>