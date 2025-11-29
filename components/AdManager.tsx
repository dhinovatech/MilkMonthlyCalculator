import React from 'react';
import { Platform, UIManager, View } from 'react-native';
import { BANNER_AD_UNIT_IDS, INTERSTITIAL_AD_UNIT_IDS } from '../constants/Ads';

let mobileAds: any = null;
let BannerAdComp: any = null;
let BannerAdSize: any = null;
let TestIds: any = null;
let InterstitialAd: any = null;
let AdEventType: any = null;

try {
  // runtime require so project still works when native package isn't installed
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const rnGMA = require('react-native-google-mobile-ads');
  mobileAds = rnGMA.default || rnGMA.mobileAds || rnGMA;
  BannerAdComp = rnGMA.BannerAd || rnGMA.Banner;
  BannerAdSize = rnGMA.BannerAdSize || rnGMA.BannerAdSizes;
  TestIds = rnGMA.TestIds;
  InterstitialAd = rnGMA.InterstitialAd;
  AdEventType = rnGMA.AdEventType;
} catch (e) {
  // package not installed; degrade gracefully
}

const getBannerUnitId = () => {
  return Platform.select({
    ios: BANNER_AD_UNIT_IDS.ios,
    android: BANNER_AD_UNIT_IDS.android,
    web: BANNER_AD_UNIT_IDS.web,
  }) as string;
};

const getInterstitialUnitId = () => {
  return Platform.select({
    ios: INTERSTITIAL_AD_UNIT_IDS.ios,
    android: INTERSTITIAL_AD_UNIT_IDS.android,
    web: INTERSTITIAL_AD_UNIT_IDS.web,
  }) as string;
};

export async function setupAdMobTestDevice() {
  if (!mobileAds) return;
  try {
    await mobileAds().initialize();
    // If API exists, set test device ids
    if (mobileAds().setRequestConfiguration) {
      try {
        mobileAds().setRequestConfiguration({
          // EMULATOR is commonly recognized by ad SDKs
          testDeviceIdentifiers: ['EMULATOR'],
        });
      } catch (e) {
        // ignore
      }
    }
  } catch (e) {
    // ignore
  }
}

export async function prepareAndShowInterstitial() {
  if (!InterstitialAd || !mobileAds) return false;
  try {
    const unitId = __DEV__ && TestIds && TestIds.INTERSTITIAL ? TestIds.INTERSTITIAL : getInterstitialUnitId();
    const interstitial = InterstitialAd.createForAdRequest(unitId, {});
    interstitial.load();
    return await new Promise<boolean>((resolve) => {
      const listener = interstitial.onAdEvent((type: any, error?: any) => {
        if (type === AdEventType.LOADED) {
          try { interstitial.show(); } catch (e) {}
        }
        if (type === AdEventType.CLOSED) {
          listener();
          resolve(true);
        }
        if (type === AdEventType.ERROR) {
          listener();
          resolve(false);
        }
      });
    });
  } catch (e) {
    return false;
  }
}

export const Banner: React.FC<{ style?: any }> = ({ style }) => {
  if (!BannerAdComp) return null;
  const unitId = __DEV__ && TestIds && TestIds.BANNER ? TestIds.BANNER : getBannerUnitId();
  try {
    // Dev-only diagnostics to help capture issues seen in FabricUIManager crashes.
    if (__DEV__) {
      try { console.log('AdManager: BannerAdComp type=', typeof BannerAdComp, 'BannerAdComp=', BannerAdComp); } catch (e) {}
      try { console.log('AdManager: BannerAdSize=', BannerAdSize); } catch (e) {}
      try { console.log('AdManager: unitId=', unitId); } catch (e) {}
    }

    // Validate unitId is a string before passing to native
    if (typeof unitId !== 'string') {
      if (__DEV__) console.warn('AdManager: skipping Banner render because unitId is not a string', unitId);
      return null;
    }

    // Ensure we pass a primitive (string/number) for `size` — some exports may be objects.
    let size: any = 'SMART_BANNER';
    if (BannerAdSize) {
      if (BannerAdSize.SMART_BANNER !== undefined && (typeof BannerAdSize.SMART_BANNER === 'string' || typeof BannerAdSize.SMART_BANNER === 'number')) {
        size = BannerAdSize.SMART_BANNER;
      } else if (typeof BannerAdSize === 'string' || typeof BannerAdSize === 'number') {
        size = BannerAdSize;
      } else if (BannerAdSize.BANNER !== undefined && (typeof BannerAdSize.BANNER === 'string' || typeof BannerAdSize.BANNER === 'number')) {
        size = BannerAdSize.BANNER;
      } else {
        // Fallback: pick the first primitive value from the exported object keys if available.
        try {
          const keys = Object.keys(BannerAdSize || {});
          for (const k of keys) {
            const v = (BannerAdSize as any)[k];
            if (typeof v === 'string' || typeof v === 'number') { size = v; break; }
          }
        } catch (e) {
          // ignore and keep default size
        }
      }
    }

    // Final safety checks
    if (typeof size !== 'string' && typeof size !== 'number') {
      if (__DEV__) console.warn('AdManager: computed banner size is not primitive, skipping render', size);
      return null;
    }

    // Wrap the native BannerAd in a plain RN View so we don't forward style objects
    // directly to the native view (Fabric issues can happen when custom props
    // receive unexpected shapes). Apply styles to the wrapper instead.
    return (
      <View style={style}>
        <BannerAdComp unitId={unitId} size={size} />
      </View>
    );
  } catch (e) {
    if (__DEV__) console.error('AdManager: error rendering BannerAdComp', e);
    return null;
  }
};

export const isAdMobAvailable = () => !!mobileAds && !!BannerAdComp && !!InterstitialAd;

// Check if a native ViewManager for banner ads is available. Different
// versions / platforms may register different names, so try a few common
// candidates and also check the component's displayName/name.
function viewManagerAvailable(): boolean {
  try {
    if (!UIManager || !UIManager.getViewManagerConfig) return false;
    const candidates: string[] = [];
    // Try names from the JS component if present
    try {
      const compName = (BannerAdComp && ((BannerAdComp as any).displayName || (BannerAdComp as any).name));
      if (compName && typeof compName === 'string') candidates.push(compName);
    } catch (e) {}
    // Common view manager names used by ad packages (best-effort)
    candidates.push('RNGADBannerView', 'RNGADBanner', 'GADBannerView', 'RNGoogleMobileAdsBannerView', 'RNGADView');

    for (const name of candidates) {
      try {
        const cfg = UIManager.getViewManagerConfig(name as any);
        if (cfg) return true;
      } catch (e) {
        // getViewManagerConfig may throw on some RN versions; ignore and continue
      }
    }
    return false;
  } catch (e) {
    return false;
  }
}

export const isAdMobAvailableWithNative = () => isAdMobAvailable() && viewManagerAvailable();

export default {
  setupAdMobTestDevice,
  prepareAndShowInterstitial,
  Banner,
  isAdMobAvailable,
  // added native-aware availability helper to
};
