package io.github.dionnedeh.butterflygarden.billing;

import java.util.Collection;
import java.util.Collections;
import java.util.List;
import java.util.Set;
import java.util.TreeSet;

/**
 * Which one-time content packs this Google account owns, decided from what
 * Google Play reports.
 *
 * Packs are one-time purchases (Play's INAPP products) sold beside the
 * Garden Pass subscription. None is sold yet: 4.0 only makes room for them,
 * and what each holds waits on the owner. A pack is kept for good, so it is
 * acknowledged and never consumed. Play then goes on reporting it, and a new
 * install gets it back by asking Play.
 *
 * As in PassEntitlement, every rule lives here, free of Android and Play
 * classes, so plain JVM tests can pin each one down. GardenBillingPlugin only
 * gathers the inputs and keeps the answer, by product id, in app-private
 * storage that is never backed up.
 */
public final class PackOwnership {

    /** What Play said about packs, or what this device last knew of it. */
    public static final class Ownership {

        /** Product ids owned, in a steady order. */
        public final Set<String> owned;
        /** A pack bought with a slow payment method that has not completed yet. */
        public final boolean pending;

        Ownership(Set<String> owned, boolean pending) {
            this.owned = Collections.unmodifiableSet(owned);
            this.pending = pending;
        }
    }

    private PackOwnership() {}

    /**
     * Play answered with every one-time purchase this account holds: decide
     * from that list alone, so a pack Play no longer reports (refunded, say)
     * is no longer owned.
     *
     * Only a verified, completed purchase owns anything; a pending one owns
     * nothing yet. A record naming the Garden Pass is never a pack, whatever
     * else it names.
     */
    public static Ownership fromPlay(List<PassEntitlement.Purchase> purchases) {
        Set<String> owned = new TreeSet<>();
        boolean pending = false;
        for (PassEntitlement.Purchase purchase : purchases) {
            if (!purchase.signatureValid || purchase.products == null || purchase.isGardenPass()) continue;
            if (purchase.purchased) {
                for (String product : purchase.products) {
                    if (product != null && !product.isEmpty()) owned.add(product);
                }
            } else if (purchase.pending) {
                pending = true;
            }
        }
        return new Ownership(owned, pending);
    }

    /**
     * Play delivered some purchases as they were made, not the whole list:
     * what it delivered is added to what this device already knew, and
     * nothing is forgotten. The next full answer (fromPlay) settles the rest.
     */
    public static Ownership withDelivered(Collection<String> remembered, boolean rememberedPending, Ownership delivered) {
        Set<String> owned = new TreeSet<>(delivered.owned);
        for (String product : remembered) {
            if (product != null && !product.isEmpty()) owned.add(product);
        }
        return new Ownership(owned, rememberedPending || delivered.pending);
    }

    /**
     * Play refunds a purchase that is not acknowledged within three days.
     * Acknowledging is all a pack ever needs: it is never consumed, since
     * consuming would let it be bought again and end its ownership.
     */
    public static boolean needsAcknowledging(boolean verified, boolean purchased, boolean acknowledged) {
        return verified && purchased && !acknowledged;
    }

    /**
     * Whether Play is asked as the app starts, or each time it is returned
     * to. Only for a Garden Pass this device follows, or a pack still being
     * bought (so a payment that completes later is acknowledged in time).
     * Owning a pack does not count: what is owned is kept on the device, and
     * the privacy policy names no other moment, so a gardener who owns a
     * pack, or nothing, never wakes Google's Billing Library by starting the
     * app.
     */
    public static boolean asksAtStartUp(boolean followingPass, boolean packPending) {
        return followingPass || packPending;
    }
}
