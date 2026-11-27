package com.instinct.wadi;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.webkit.*;
import java.util.ArrayList;

public class MainActivity extends Activity {
  static final String HOME = "https://wadi-9ni.pages.dev/";
  WebView web;
  PermissionRequest pending;
  ArrayList<String> pendingGrant;
  ValueCallback<Uri[]> fileCb;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    Window w = getWindow();
    if (Build.VERSION.SDK_INT >= 21) { w.setStatusBarColor(Color.parseColor("#0d8a6a")); w.setNavigationBarColor(Color.WHITE); }
    web = new WebView(this);
    setContentView(web);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setAllowFileAccess(false);
    s.setUserAgentString(s.getUserAgentString() + " WadiApp/3");
    CookieManager.getInstance().setAcceptCookie(true);
    web.setWebViewClient(new WebViewClient() {
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
        Uri u = r.getUrl();
        String h = u.getHost() == null ? "" : u.getHost();
        if (h.equals("wadi-9ni.pages.dev") || h.endsWith(".supabase.co")) return false;
        try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) {}
        return true;
      }
    });
    web.setWebChromeClient(new WebChromeClient() {
      @Override public void onPermissionRequest(final PermissionRequest req) {
        runOnUiThread(new Runnable() { public void run() {
          if (!req.getOrigin().toString().startsWith("https://wadi-9ni.pages.dev")) { req.deny(); return; }
          ArrayList<String> grant = new ArrayList<String>();
          ArrayList<String> need = new ArrayList<String>();
          for (String r : req.getResources()) {
            if (r.equals(PermissionRequest.RESOURCE_AUDIO_CAPTURE)) { grant.add(r); need.add(Manifest.permission.RECORD_AUDIO); }
            else if (r.equals(PermissionRequest.RESOURCE_VIDEO_CAPTURE)) { grant.add(r); need.add(Manifest.permission.CAMERA); }
          }
          if (grant.isEmpty()) { req.deny(); return; }
          ArrayList<String> missing = new ArrayList<String>();
          if (Build.VERSION.SDK_INT >= 23) for (String p : need) if (checkSelfPermission(p) != PackageManager.PERMISSION_GRANTED) missing.add(p);
          if (missing.isEmpty()) { req.grant(grant.toArray(new String[0])); }
          else { pending = req; pendingGrant = grant; requestPermissions(missing.toArray(new String[0]), 7); }
        }});
      }
      @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
        if (fileCb != null) fileCb.onReceiveValue(null);
        fileCb = cb;
        try { startActivityForResult(p.createIntent(), 9); }
        catch (Exception e) { fileCb = null; return false; }
        return true;
      }
    });
    web.setDownloadListener(new DownloadListener() {
      public void onDownloadStart(String url, String ua, String cd, String mime, long len) {
        try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); } catch (Exception e) {}
      }
    });
    if (b != null) web.restoreState(b); else web.loadUrl(HOME);
  }

  @Override public void onRequestPermissionsResult(int code, String[] p, int[] r) {
    if (code == 7 && pending != null) {
      ArrayList<String> ok = new ArrayList<String>();
      for (String g : pendingGrant) {
        String perm = g.equals(PermissionRequest.RESOURCE_VIDEO_CAPTURE) ? Manifest.permission.CAMERA : Manifest.permission.RECORD_AUDIO;
        boolean granted = false;
        for (int i = 0; i < p.length; i++) if (p[i].equals(perm) && r[i] == PackageManager.PERMISSION_GRANTED) granted = true;
        if (!granted && Build.VERSION.SDK_INT >= 23 && checkSelfPermission(perm) == PackageManager.PERMISSION_GRANTED) granted = true;
        if (granted) ok.add(g);
      }
      if (ok.isEmpty()) pending.deny(); else pending.grant(ok.toArray(new String[0]));
      pending = null; pendingGrant = null;
    }
  }
  @Override protected void onActivityResult(int req, int res, Intent d) {
    if (req == 9 && fileCb != null) { fileCb.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(res, d)); fileCb = null; }
  }
  @Override protected void onSaveInstanceState(Bundle o) { super.onSaveInstanceState(o); web.saveState(o); }
  @Override public void onBackPressed() { if (web.canGoBack()) web.goBack(); else super.onBackPressed(); }
}
