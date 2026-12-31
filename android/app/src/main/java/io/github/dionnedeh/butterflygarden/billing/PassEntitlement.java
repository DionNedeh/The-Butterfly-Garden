package io.github.dionnedeh.butterflygarden.billing;

import java.util.List;

/**
 * Whether the Garden Pass is open, decided from what Google Play reports.
 *
 * Every rule lives here, free of Android and Play classes, so plain JVM tests
 * can pin each one down. GardenBillingPlugin only gathers the inputs.
 */
public final class PassEntitlement {

    /** The one subscription the app sells, as created in Play Console. */
    public static final String PRODUCT_ID = "garden_pass";

    /**
     * How long a Pass Play last confirmed stays open while Play cannot be
     * asked at all (no Play Store service, say). Play's own purchase cache
     * usually answers offline, so this is a fallback, not the normal path.
     */
    public static final long OFFLINE_TRUST_MS = 7L * 24 * 60 * 60 * 1000;

    public enum State {
        /** Paid for and confirmed. The only state that opens the Pass. */
        ACTIVE,
        /** Bought with a slow payment method that has not completed yet. */
        PENDING,
        /**
         * On hold after a payment failed, or paused by the gardener: Play
         * reports both alike, so the app says "on hold or paused", and either
         * is fixed in Play's subscription centre.
         */
        SUSPENDED,
        /** No current subscription. */
        INACTIVE,
        /** Play could not be asked, and nothing recent enough to trust. */
        UNAVAILABLE,
        /** This build has no licence key, so no purchase can be verified. */
        UNCONFIGURED,
    }

    /** One purchase record, reduced to what the rules need; PackOwnership reads one-time purchases this way too. */
    public static final class Purchase {

        final List<String> products;
        final boolean purchased;
        final boolean pending;
        final boolean suspended;
        final boolean signatureValid;

        public Purchase(List<String> products, boolean purchased, boolean pending, boolean suspended, boolean signatureValid) {
            this.products = products;
            this.purchased = purchased;
            this.pending = pending;
            this.suspended = suspended;
            this.signatureValid = signatureValid;
        }

        boolean isGardenPass() {
            return products != null && products.contains(PRODUCT_ID);
        }
    }

    /** The outcome, and what to remember for next time. */
    public static final class Decision {

        public final State state;
        /** True when the answer comes from the offline allowance, not from Play just now. */
        public final boolean fromCache;
        /** True once, when a Pass this device had confirmed is found to have ended. */
        public final boolean lapsed;
        /** When Play last confirmed an active Pass; 0 to forget it. */
        public final long verifiedActiveAt;

        Decision(State state, boolean fromCache, boolean lapsed, long verifiedActiveAt) {
            this.state = state;
            this.fromCache = fromCache;
            this.lapsed = lapsed;
            this.verifiedActiveAt = verifiedActiveAt;
        }
    }

    private PassEntitlement() {}

    /** The two auto-renewing base plans in the 4.0 plan (D-1), without promotions. */
    static boolean launchPlan(String plan, String offerId, String period) {
        return offerId == null && (
            ("monthly".equals(plan) && "P1M".equals(period)) ||
            ("yearly".equals(plan) && "P1Y".equals(period))
        );
    }

    /**
     * Play answered: decide from its purchase list alone.
     *
     * Only a verified record counts. Active beats pending beats suspended, so
     * a gardener switching plans is never locked out mid-change. The cached
     * confirmation is refreshed while active and dropped otherwise.
     */
    public static Decision fromPlay(List<Purchase> purchases, long previouslyVerifiedAt, long now) {
        boolean active = false;
        boolean pending = false;
        boolean suspended = false;
        for (Purchase purchase : purchases) {
            if (!purchase.isGardenPass() || !purchase.signatureValid) continue;
            if (purchase.purchased && purchase.suspended) suspended = true;
            else if (purchase.purchased) active = true;
            else if (purchase.pending) pending = true;
        }
        if (active) return new Decision(State.ACTIVE, false, false, now);
        boolean lapsed = previouslyVerifiedAt > 0;
        if (pending) return new Decision(State.PENDING, false, false, 0);
        if (suspended) return new Decision(State.SUSPENDED, false, lapsed, 0);
        return new Decision(State.INACTIVE, false, lapsed, 0);
    }

    /**
     * The time to judge the offline allowance by, given the wall clock and
     * the phone's running time (elapsed since boot), and the same two as they
     * read at the last check, along with that check's boot.
     *
     * The wall clock can be turned back or held still, so this never reads
     * earlier than the time already seen at the last check, and within one
     * boot it moves on by however long the phone has really been running
     * since, whatever the clock says. Boot numbers below zero are unknown and
     * earn no running time.
     */
    public static long trustedNow(long wallNow, long elapsedNow, int boot, long seenAt, long seenElapsed, int seenBoot) {
        long floor = seenAt;
        if (seenAt > 0 && boot >= 0 && boot == seenBoot && elapsedNow >= seenElapsed) {
            floor = seenAt + (elapsedNow - seenElapsed);
        }
        return Math.max(wallNow, floor);
    }

    /**
     * Play could not be asked. Honour a recent confirmation from this device
     * for up to OFFLINE_TRUST_MS; never for someone Play never confirmed, and
     * never when the time reads earlier than the confirmation. `now` is
     * trustedNow, so a clock turned back or held still cannot stretch the
     * allowance either.
     */
    public static Decision whenPlayUnreachable(long verifiedActiveAt, long now) {
        long age = now - verifiedActiveAt;
        if (verifiedActiveAt > 0 && age >= 0 && age <= OFFLINE_TRUST_MS) {
            return new Decision(State.ACTIVE, true, false, verifiedActiveAt);
        }
        return new Decision(State.UNAVAILABLE, false, false, verifiedActiveAt);
    }

    /**
     * The answer to give as a subscriber's app starts, before Play has
     * answered: the Pass this device last confirmed, honoured exactly as
     * whenPlayUnreachable honours it, or null to wait for Play. So the Pass's
     * outfits and scenes stay on screen from the first frame, yet nobody Play
     * never confirmed is let in, and nothing older than OFFLINE_TRUST_MS by
     * trustedNow is either. Play's own answer replaces it as soon as it
     * comes, and closes the Pass if it has ended.
     */
    public static Decision provisional(long verifiedActiveAt, long now) {
        Decision offline = whenPlayUnreachable(verifiedActiveAt, now);
        return offline.state == State.ACTIVE ? offline : null;
    }

    /** Without a licence key nothing can be verified, so nothing is granted. */
    public static Decision unconfigured() {
        return new Decision(State.UNCONFIGURED, false, false, 0);
    }
}
