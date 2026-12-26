package io.github.dionnedeh.butterflygarden.billing;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import io.github.dionnedeh.butterflygarden.billing.PackOwnership.Ownership;
import io.github.dionnedeh.butterflygarden.billing.PassEntitlement.Purchase;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import org.junit.Test;

public class PackOwnershipTest {

    private static final String MEADOW = "pack_meadow";
    private static final String MOONLIT = "pack_moonlit";

    private static Purchase owned(String... products) {
        return new Purchase(Arrays.asList(products), true, false, false, true);
    }

    private static Purchase pending(String product) {
        return new Purchase(Collections.singletonList(product), false, true, false, true);
    }

    private static Ownership fromPlay(Purchase... purchases) {
        return PackOwnership.fromPlay(Arrays.asList(purchases));
    }

    private static List<String> list(Ownership ownership) {
        return new ArrayList<>(ownership.owned);
    }

    @Test
    public void aVerifiedPurchaseOwnsItsPackByProductId() {
        Ownership ownership = fromPlay(owned(MOONLIT), owned(MEADOW));
        // Kept in a steady order, whatever order Play gave.
        assertEquals(Arrays.asList(MEADOW, MOONLIT), list(ownership));
        assertFalse(ownership.pending);
    }

    @Test
    public void onePurchaseCanOwnSeveralPacks() {
        assertEquals(Arrays.asList(MEADOW, MOONLIT), list(fromPlay(owned(MEADOW, MOONLIT))));
    }

    @Test
    public void anUnverifiedPurchaseOwnsNothing() {
        Purchase forged = new Purchase(Collections.singletonList(MEADOW), true, false, false, false);
        assertTrue(fromPlay(forged).owned.isEmpty());
        assertFalse(fromPlay(new Purchase(Collections.singletonList(MEADOW), false, true, false, false)).pending);
    }

    @Test
    public void aPendingPaymentOwnsNothingYetButIsFollowed() {
        Ownership ownership = fromPlay(pending(MEADOW));
        assertTrue(ownership.owned.isEmpty());
        assertTrue(ownership.pending);
        assertTrue(PackOwnership.asksAtStartUp(false, ownership.pending));
    }

    @Test
    public void theGardenPassIsNeverAPack() {
        assertTrue(fromPlay(owned(PassEntitlement.PRODUCT_ID)).owned.isEmpty());
        assertTrue(fromPlay(owned(PassEntitlement.PRODUCT_ID, MEADOW)).owned.isEmpty());
    }

    @Test
    public void missingOrEmptyProductIdsOwnNothing() {
        assertTrue(fromPlay(new Purchase(null, true, false, false, true)).owned.isEmpty());
        assertTrue(fromPlay(owned("")).owned.isEmpty());
        assertTrue(fromPlay(new Purchase(Collections.singletonList(null), true, false, false, true)).owned.isEmpty());
    }

    @Test
    public void nothingFromPlayOwnsNothing() {
        Ownership ownership = fromPlay();
        assertTrue(ownership.owned.isEmpty());
        assertFalse(ownership.pending);
    }

    @Test
    public void aNewInstallGetsItsPacksBackFromPlaysFullAnswer() {
        // Nothing is remembered on a new install; Play's answer is all it needs.
        assertEquals(Collections.singletonList(MEADOW), list(fromPlay(owned(MEADOW))));
    }

    @Test
    public void aPackPlayNoLongerReportsIsNoLongerOwned() {
        // The full answer replaces what was remembered: a refunded pack goes.
        Ownership before = fromPlay(owned(MEADOW), owned(MOONLIT));
        Ownership after = fromPlay(owned(MOONLIT));
        assertEquals(2, before.owned.size());
        assertEquals(Collections.singletonList(MOONLIT), list(after));
    }

    @Test
    public void aPurchaseAsItIsMadeOnlyAdds() {
        Ownership delivered = fromPlay(owned(MOONLIT));
        Ownership ownership = PackOwnership.withDelivered(Collections.singletonList(MEADOW), false, delivered);
        assertEquals(Arrays.asList(MEADOW, MOONLIT), list(ownership));
        assertFalse(ownership.pending);
        // A pending pack this device already knew of stays followed.
        assertTrue(PackOwnership.withDelivered(Collections.<String>emptyList(), true, delivered).pending);
        assertTrue(PackOwnership.withDelivered(Collections.<String>emptyList(), false, fromPlay(pending(MEADOW))).pending);
    }

    @Test
    public void ownershipCannotBeChangedFromOutside() {
        Ownership ownership = fromPlay(owned(MEADOW));
        try {
            ownership.owned.add(MOONLIT);
        } catch (UnsupportedOperationException expected) {
            assertEquals(Collections.singletonList(MEADOW), list(ownership));
            return;
        }
        throw new AssertionError("ownership was changed from outside");
    }

    @Test
    public void onlyAVerifiedCompletedUnacknowledgedPurchaseIsAcknowledged() {
        assertTrue(PackOwnership.needsAcknowledging(true, true, false));
        assertFalse(PackOwnership.needsAcknowledging(true, true, true));
        assertFalse(PackOwnership.needsAcknowledging(true, false, false));
        assertFalse(PackOwnership.needsAcknowledging(false, true, false));
    }

    @Test
    public void owningAPackNeverWakesPlayAtStartUp() {
        // Owned packs are kept on the device, so owning one, or nothing,
        // asks Play nothing as the app starts.
        assertFalse(PackOwnership.asksAtStartUp(false, false));
        // A Pass this device follows, or a pack still being bought, does.
        assertTrue(PackOwnership.asksAtStartUp(true, false));
        assertTrue(PackOwnership.asksAtStartUp(false, true));
    }
}
