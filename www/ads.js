/**
 * AdMob, only inside the Android app.
 *
 * Rules: no ad ever starts by itself or blocks the way on. Banners appear in menus, never during play.
 * Rewarded ads run only after the player asks for the reward.
 */
var Ads = new function() {
  var BANNERS = {
    home:  { adId: 'ca-app-pub-8174751864694478/7671560357', position: 'BOTTOM_CENTER' },
    pause: { adId: 'ca-app-pub-8174751864694478/9447676450', position: 'TOP_CENTER' }
  };
  var REWARDED = {
    bonus:  'ca-app-pub-8174751864694478/1473830978',
    revive: 'ca-app-pub-8174751864694478/6821513114'
  };

  var cap = window.Capacitor;
  var native = !!(cap && cap.getPlatform && cap.getPlatform() !== 'web' && cap.Plugins && cap.Plugins.AdMob);
  var plugin = native ? cap.Plugins.AdMob : null;
  var queue = Promise.resolve(), wanted = null;

  this.available = native;
  this.privacyOptions = false; // true where players must be able to change their ad choice later (Europe)

  // One call at a time, so that a quick show and hide cannot arrive in the wrong order
  function enqueue(task) {
    queue = queue.then(task).catch(function(e) { console.warn('Ad banner failed:', e); });
  }

  // Menus make room for a banner with these variables
  function reserve(name, height) {
    var style = document.documentElement.style;
    style.setProperty('--ad-top', (name === 'pause' ? height : 0) + 'px');
    style.setProperty('--ad-bottom', (name === 'home' ? height : 0) + 'px');
  }

  this.start = function() {
    if(!native) return;
    enqueue(function() {
      plugin.addListener('bannerAdSizeChanged', function(size) { reserve(wanted, size && size.height || 0); });
      return askConsent().then(function() { return plugin.initialize({ initializeForTesting: false, testingDevices: [] }); });
    });
  };

  // Google's own consent form, shown only where the law asks for it. The form itself is made in AdMob (Privacy & messaging).
  // If it cannot be loaded, Google decides which ads may be shown without consent
  function askConsent() {
    return plugin.requestConsentInfo().then(function(info) {
      return info.status === 'REQUIRED' && info.isConsentFormAvailable ? plugin.showConsentForm() : info;
    }).then(function(info) {
      Ads.privacyOptions = info.privacyOptionsRequirementStatus === 'REQUIRED';
    }).catch(function(e) { console.warn('Ad consent failed:', e); });
  }

  this.showPrivacyOptions = function() {
    if(native) plugin.showPrivacyOptionsForm().catch(function(e) { console.warn('Ad privacy options failed:', e); });
  };

  // name: 'home', 'pause' or null for no banner
  this.banner = function(name) {
    if(!native || name === wanted) return;
    var before = wanted;
    wanted = name;
    reserve(name, name ? 50 : 0);
    enqueue(function() {
      return before ? plugin.removeBanner() : null;
    });
    if(name) enqueue(function() {
      if(wanted !== name) return null;
      return plugin.showBanner({ adId: BANNERS[name].adId, position: BANNERS[name].position, margin: 0, isTesting: false });
    });
  };

  // done(true) when the player earned the reward. If no ad can be shown, the player gets it anyway.
  this.rewarded = function(name, done) {
    if(!native) { done(true); return; }
    var listeners = [], earned = false, finished = false, audio = Sound.context();
    function finish(result) {
      if(finished) return;
      finished = true;
      listeners.forEach(function(l) { Promise.resolve(l).then(function(handle) { handle.remove(); }); });
      if(audio) audio.resume();
      done(result);
    }
    function on(event, callback) { listeners.push(plugin.addListener(event, callback)); }
    on('onRewardedVideoAdReward', function() { earned = true; });
    on('onRewardedVideoAdDismissed', function() { finish(earned); });
    on('onRewardedVideoAdFailedToShow', function() { finish(true); });

    var tooSlow = new Promise(function(resolve, reject) { setTimeout(reject, 9000, new Error('The ad took too long to load')); });
    Promise.race([plugin.prepareRewardVideoAd({ adId: REWARDED[name], isTesting: false }), tooSlow]).then(function() {
      if(audio) audio.suspend();
      return plugin.showRewardVideoAd();
    }).catch(function(e) {
      console.warn('Rewarded ad failed:', e);
      finish(true);
    });
  };
};
