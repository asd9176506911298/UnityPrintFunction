console.log("[*] mono_hook.js loaded");

var mono = Process.findModuleByName("mono-2.0-bdwgc.dll");
if (!mono) {
    console.log("[-] mono-2.0-bdwgc.dll not found");
} else {
    console.log("[+] Found mono at: " + mono.base);
}

var mono_method_get_name_ptr    = mono.getExportByName("mono_method_get_name");
var mono_runtime_invoke_ptr     = mono.getExportByName("mono_runtime_invoke");
var mono_method_get_class_ptr   = mono.getExportByName("mono_method_get_class");
var mono_class_get_name_ptr     = mono.getExportByName("mono_class_get_name");

var mono_method_get_name  = new NativeFunction(mono_method_get_name_ptr,  "pointer", ["pointer"]);
var mono_method_get_class = new NativeFunction(mono_method_get_class_ptr, "pointer", ["pointer"]);
var mono_class_get_name   = new NativeFunction(mono_class_get_name_ptr,   "pointer", ["pointer"]);

var orig_mono_runtime_invoke = new NativeFunction(
    mono_runtime_invoke_ptr,
    "pointer",
    ["pointer", "pointer", "pointer", "pointer"]
);

var seen = new Set(); // ← Seen

Interceptor.replace(
    mono_runtime_invoke_ptr,
    new NativeCallback(function (method, obj, params, exc) {

        var klass      = mono_method_get_class(method);
        var className  = mono_class_get_name(klass).readCString();
        var methodName = mono_method_get_name(method).readCString();
        var key        = className + "::" + methodName;

        if (!seen.has(key)) {
            seen.add(key);
            console.log("[CALL] " + key);
        }

        return orig_mono_runtime_invoke(method, obj, params, exc);
    },
    "pointer", ["pointer", "pointer", "pointer", "pointer"])
);