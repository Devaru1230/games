package com.undercurrentlabs.aliven;

import com.android.billingclient.api.AcknowledgePurchaseParams;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryPurchasesParams;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.Collections;
import java.util.List;

/**
 * One-time "Aliven Pro" purchase through Google Play.
 * Every game asks for Pro with its own name; the app always sells the single
 * product PRO_ID, so buying once unlocks Pro everywhere.
 */
@CapacitorPlugin(name = "PlayBilling")
public class PlayBillingPlugin extends Plugin {
    static final String PRO_ID = "aliven_pro";
    private BillingClient client;
    private PluginCall pendingBuy;

    @Override
    public void load() {
        client = BillingClient.newBuilder(getContext())
            .setListener(this::onPurchases)
            .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
            .build();
    }

    private interface Ready { void run(); }

    private void connect(PluginCall call, Ready then) {
        if (client.isReady()) { then.run(); return; }
        client.startConnection(new BillingClientStateListener() {
            @Override public void onBillingSetupFinished(BillingResult r) {
                if (r.getResponseCode() == BillingClient.BillingResponseCode.OK) then.run();
                else answer(call, false, "Google Play is not available right now.");
            }
            @Override public void onBillingServiceDisconnected() { }
        });
    }

    private static void answer(PluginCall call, boolean ok, String msg) {
        if (call == null) return;
        JSObject o = new JSObject();
        o.put("ok", ok);
        if (msg != null) o.put("message", msg);
        call.resolve(o);
    }

    private static boolean ownsPro(Purchase p) {
        return p.getProducts().contains(PRO_ID)
            && p.getPurchaseState() == Purchase.PurchaseState.PURCHASED;
    }

    private void acknowledge(Purchase p) {
        if (p.isAcknowledged()) return;
        client.acknowledgePurchase(
            AcknowledgePurchaseParams.newBuilder().setPurchaseToken(p.getPurchaseToken()).build(),
            r -> { });
    }

    @PluginMethod
    public void purchase(PluginCall call) {
        connect(call, () -> {
            QueryProductDetailsParams q = QueryProductDetailsParams.newBuilder()
                .setProductList(Collections.singletonList(
                    QueryProductDetailsParams.Product.newBuilder()
                        .setProductId(PRO_ID)
                        .setProductType(BillingClient.ProductType.INAPP).build()))
                .build();
            client.queryProductDetailsAsync(q, (r, result) -> {
                List<ProductDetails> list = result == null ? null : result.getProductDetailsList();
                if (r.getResponseCode() != BillingClient.BillingResponseCode.OK || list == null || list.isEmpty()) {
                    answer(call, false, "Pro is not available in the store yet.");
                    return;
                }
                ProductDetails d = list.get(0);
                BillingFlowParams f = BillingFlowParams.newBuilder()
                    .setProductDetailsParamsList(Collections.singletonList(
                        BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(d).build()))
                    .build();
                pendingBuy = call;
                getActivity().runOnUiThread(() -> {
                    BillingResult res = client.launchBillingFlow(getActivity(), f);
                    if (res.getResponseCode() == BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED) {
                        pendingBuy = null;
                        answer(call, true, null);
                    } else if (res.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                        pendingBuy = null;
                        answer(call, false, null);
                    }
                });
            });
        });
    }

    private void onPurchases(BillingResult r, List<Purchase> list) {
        PluginCall call = pendingBuy;
        pendingBuy = null;
        boolean ok = false;
        if (r.getResponseCode() == BillingClient.BillingResponseCode.OK && list != null) {
            for (Purchase p : list) if (ownsPro(p)) { acknowledge(p); ok = true; }
        } else if (r.getResponseCode() == BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED) {
            ok = true;
        }
        answer(call, ok, null);
    }

    @PluginMethod
    public void restore(PluginCall call) {
        connect(call, () -> client.queryPurchasesAsync(
            QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.INAPP).build(),
            (r, list) -> {
                boolean ok = false;
                if (r.getResponseCode() == BillingClient.BillingResponseCode.OK && list != null) {
                    for (Purchase p : list) if (ownsPro(p)) { acknowledge(p); ok = true; }
                }
                answer(call, ok, null);
            }));
    }
}
