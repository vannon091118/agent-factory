// \0rolldown/runtime.js
var e = Object.create, t = Object.defineProperty, n = Object.getOwnPropertyDescriptor, r = Object.getOwnPropertyNames, i = Object.getPrototypeOf, a = Object.prototype.hasOwnProperty, o = (e, t) => () => (t || (e((t = { exports: {} }).exports, t, t.exports), e = null), t.exports), s = (e, i, o, s) => {
	if (i && typeof i == "object" || typeof i == "function") for (let c of r(i)) !a.call(e, c) && c !== o && (s = n(i, c), t(e, c, {
		get: s && s.get && !s.configurable ? s.get : () => i[c],
		enumerable: !s || s.enumerable
	}));
	return e;
}, c = (n, r, o) => (o = n == null ? {} : e(i(n)), s(r || !n || !n.__esModule || !a.call(n, "default") ? t(o, "default", {
	value: n,
	enumerable: !0
}) : o, n)), l = /* @__PURE__ */ o(((e) => {
	var t = Symbol.for("react.transitional.element"), n = Symbol.for("react.portal"), r = Symbol.for("react.fragment"), i = Symbol.for("react.strict_mode"), a = Symbol.for("react.profiler"), o = Symbol.for("react.consumer"), s = Symbol.for("react.context"), c = Symbol.for("react.forward_ref"), l = Symbol.for("react.suspense"), u = Symbol.for("react.memo"), d = Symbol.for("react.lazy"), f = Symbol.for("react.activity"), p = Symbol.for("react.view_transition"), m = Symbol.iterator;
	function h(e) {
		return typeof e != "object" || !e ? null : (e = m && e[m] || e["@@iterator"], typeof e == "function" ? e : null);
	}
	var g = {
		isMounted: function() {
			return !1;
		},
		enqueueForceUpdate: function() {},
		enqueueReplaceState: function() {},
		enqueueSetState: function() {}
	}, _ = Object.assign, v = {};
	function y(e, t, n) {
		this.props = e, this.context = t, this.refs = v, this.updater = n || g;
	}
	y.prototype.isReactComponent = {}, y.prototype.setState = function(e, t) {
		if (typeof e != "object" && typeof e != "function" && e != null) throw Error("takes an object of state variables to update or a function which returns an object of state variables.");
		this.updater.enqueueSetState(this, e, t, "setState");
	}, y.prototype.forceUpdate = function(e) {
		this.updater.enqueueForceUpdate(this, e, "forceUpdate");
	};
	function b() {}
	b.prototype = y.prototype;
	function x(e, t, n) {
		this.props = e, this.context = t, this.refs = v, this.updater = n || g;
	}
	var S = x.prototype = new b();
	S.constructor = x, _(S, y.prototype), S.isPureReactComponent = !0;
	var C = Array.isArray;
	function w() {}
	var T = {
		H: null,
		A: null,
		T: null,
		S: null
	}, E = Object.prototype.hasOwnProperty;
	function D(e, n, r) {
		var i = r.ref;
		return {
			$$typeof: t,
			type: e,
			key: n,
			ref: i === void 0 ? null : i,
			props: r
		};
	}
	function O(e, t) {
		return D(e.type, t, e.props);
	}
	function k(e) {
		return typeof e == "object" && !!e && e.$$typeof === t;
	}
	function A(e) {
		var t = {
			"=": "=0",
			":": "=2"
		};
		return "$" + e.replace(/[=:]/g, function(e) {
			return t[e];
		});
	}
	var ee = /\/+/g;
	function te(e, t) {
		return typeof e == "object" && e && e.key != null ? A("" + e.key) : t.toString(36);
	}
	function j(e) {
		switch (e.status) {
			case "fulfilled": return e.value;
			case "rejected": throw e.reason;
			default: switch (typeof e.status == "string" ? e.then(w, w) : (e.status = "pending", e.then(function(t) {
				e.status === "pending" && (e.status = "fulfilled", e.value = t);
			}, function(t) {
				e.status === "pending" && (e.status = "rejected", e.reason = t);
			})), e.status) {
				case "fulfilled": return e.value;
				case "rejected": throw e.reason;
			}
		}
		throw e;
	}
	function M(e, r, i, a, o) {
		var s = typeof e;
		(s === "undefined" || s === "boolean") && (e = null);
		var c = !1;
		if (e === null) c = !0;
		else switch (s) {
			case "bigint":
			case "string":
			case "number":
				c = !0;
				break;
			case "object": switch (e.$$typeof) {
				case t:
				case n:
					c = !0;
					break;
				case d: return c = e._init, M(c(e._payload), r, i, a, o);
			}
		}
		if (c) return o = o(e), c = a === "" ? "." + te(e, 0) : a, C(o) ? (i = "", c != null && (i = c.replace(ee, "$&/") + "/"), M(o, r, i, "", function(e) {
			return e;
		})) : o != null && (k(o) && (o = O(o, i + (o.key == null || e && e.key === o.key ? "" : ("" + o.key).replace(ee, "$&/") + "/") + c)), r.push(o)), 1;
		c = 0;
		var l = a === "" ? "." : a + ":";
		if (C(e)) for (var u = 0; u < e.length; u++) a = e[u], s = l + te(a, u), c += M(a, r, i, s, o);
		else if (u = h(e), typeof u == "function") for (e = u.call(e), u = 0; !(a = e.next()).done;) a = a.value, s = l + te(a, u++), c += M(a, r, i, s, o);
		else if (s === "object") {
			if (typeof e.then == "function") return M(j(e), r, i, a, o);
			throw r = String(e), Error("Objects are not valid as a React child (found: " + (r === "[object Object]" ? "object with keys {" + Object.keys(e).join(", ") + "}" : r) + "). If you meant to render a collection of children, use an array instead.");
		}
		return c;
	}
	function N(e, t, n) {
		if (e == null) return e;
		var r = [], i = 0;
		return M(e, r, "", "", function(e) {
			return t.call(n, e, i++);
		}), r;
	}
	function ne(e) {
		if (e._status === -1) {
			var t = (0, e._result)();
			t.then(function(n) {
				(e._status === 0 || e._status === -1) && (e._status = 1, e._result = n, t.status === void 0 && (t.status = "fulfilled", t.value = n));
			}, function(n) {
				(e._status === 0 || e._status === -1) && (e._status = 2, e._result = n, t.status === void 0 && (t.status = "rejected", t.reason = n));
			}), e._status === -1 && (e._status = 0, e._result = t);
		}
		if (e._status === 1) return e._result.default;
		throw e._result;
	}
	var re = typeof reportError == "function" ? reportError : function(e) {
		if (typeof window == "object" && typeof window.ErrorEvent == "function") {
			var t = new window.ErrorEvent("error", {
				bubbles: !0,
				cancelable: !0,
				message: typeof e == "object" && e && typeof e.message == "string" ? String(e.message) : String(e),
				error: e
			});
			if (!window.dispatchEvent(t)) return;
		} else if (typeof process == "object" && typeof process.emit == "function") {
			process.emit("uncaughtException", e);
			return;
		}
		console.error(e);
	};
	function ie(e) {
		var t = T.T, n = {};
		n.types = t === null ? null : t.types, T.T = n;
		try {
			var r = e(), i = T.S;
			i !== null && i(n, r), typeof r == "object" && r && typeof r.then == "function" && r.then(w, re);
		} catch (e) {
			re(e);
		} finally {
			t !== null && n.types !== null && (t.types = n.types), T.T = t;
		}
	}
	function ae(e) {
		var t = T.T;
		if (t !== null) {
			var n = t.types;
			n === null ? t.types = [e] : n.indexOf(e) === -1 && n.push(e);
		} else ie(ae.bind(null, e));
	}
	var oe = {
		map: N,
		forEach: function(e, t, n) {
			N(e, function() {
				t.apply(this, arguments);
			}, n);
		},
		count: function(e) {
			var t = 0;
			return N(e, function() {
				t++;
			}), t;
		},
		toArray: function(e) {
			return N(e, function(e) {
				return e;
			}) || [];
		},
		only: function(e) {
			if (!k(e)) throw Error("React.Children.only expected to receive a single React element child.");
			return e;
		}
	};
	e.Activity = f, e.Children = oe, e.Component = y, e.Fragment = r, e.Profiler = a, e.PureComponent = x, e.StrictMode = i, e.Suspense = l, e.ViewTransition = p, e.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE = T, e.__COMPILER_RUNTIME = {
		__proto__: null,
		c: function(e) {
			return T.H.useMemoCache(e);
		}
	}, e.addTransitionType = ae, e.cache = function(e) {
		return function() {
			return e.apply(null, arguments);
		};
	}, e.cacheSignal = function() {
		return null;
	}, e.cloneElement = function(e, t, n) {
		if (e == null) throw Error("The argument must be a React element, but you passed " + e + ".");
		var r = _({}, e.props), i = e.key;
		if (t != null) for (a in t.key !== void 0 && (i = "" + t.key), t) !E.call(t, a) || a === "key" || a === "__self" || a === "__source" || a === "ref" && t.ref === void 0 || (r[a] = t[a]);
		var a = arguments.length - 2;
		if (a === 1) r.children = n;
		else if (1 < a) {
			for (var o = Array(a), s = 0; s < a; s++) o[s] = arguments[s + 2];
			r.children = o;
		}
		return D(e.type, i, r);
	}, e.createContext = function(e) {
		return e = {
			$$typeof: s,
			_currentValue: e,
			_currentValue2: e,
			_threadCount: 0,
			Provider: null,
			Consumer: null
		}, e.Provider = e, e.Consumer = {
			$$typeof: o,
			_context: e
		}, e;
	}, e.createElement = function(e, t, n) {
		var r, i = {}, a = null;
		if (t != null) for (r in t.key !== void 0 && (a = "" + t.key), t) E.call(t, r) && r !== "key" && r !== "__self" && r !== "__source" && (i[r] = t[r]);
		var o = arguments.length - 2;
		if (o === 1) i.children = n;
		else if (1 < o) {
			for (var s = Array(o), c = 0; c < o; c++) s[c] = arguments[c + 2];
			i.children = s;
		}
		if (e && e.defaultProps) for (r in o = e.defaultProps, o) i[r] === void 0 && (i[r] = o[r]);
		return D(e, a, i);
	}, e.createRef = function() {
		return { current: null };
	}, e.forwardRef = function(e) {
		return {
			$$typeof: c,
			render: e
		};
	}, e.isValidElement = k, e.lazy = function(e) {
		return {
			$$typeof: d,
			_payload: {
				_status: -1,
				_result: e
			},
			_init: ne
		};
	}, e.memo = function(e, t) {
		return {
			$$typeof: u,
			type: e,
			compare: t === void 0 ? null : t
		};
	}, e.startTransition = ie, e.unstable_useCacheRefresh = function() {
		return T.H.useCacheRefresh();
	}, e.use = function(e) {
		return T.H.use(e);
	}, e.useActionState = function(e, t, n) {
		return T.H.useActionState(e, t, n);
	}, e.useCallback = function(e, t) {
		return T.H.useCallback(e, t);
	}, e.useContext = function(e) {
		return T.H.useContext(e);
	}, e.useDebugValue = function() {}, e.useDeferredValue = function(e, t) {
		return T.H.useDeferredValue(e, t);
	}, e.useEffect = function(e, t) {
		return T.H.useEffect(e, t);
	}, e.useEffectEvent = function(e) {
		return T.H.useEffectEvent(e);
	}, e.useId = function() {
		return T.H.useId();
	}, e.useImperativeHandle = function(e, t, n) {
		return T.H.useImperativeHandle(e, t, n);
	}, e.useInsertionEffect = function(e, t) {
		return T.H.useInsertionEffect(e, t);
	}, e.useLayoutEffect = function(e, t) {
		return T.H.useLayoutEffect(e, t);
	}, e.useMemo = function(e, t) {
		return T.H.useMemo(e, t);
	}, e.useOptimistic = function(e, t) {
		return T.H.useOptimistic(e, t);
	}, e.useReducer = function(e, t, n) {
		return T.H.useReducer(e, t, n);
	}, e.useRef = function(e) {
		return T.H.useRef(e);
	}, e.useState = function(e) {
		return T.H.useState(e);
	}, e.useSyncExternalStore = function(e, t, n) {
		return T.H.useSyncExternalStore(e, t, n);
	}, e.useTransition = function() {
		return T.H.useTransition();
	}, e.version = "19.3.1";
})), u = /* @__PURE__ */ o(((e, t) => {
	t.exports = l();
})), d = /* @__PURE__ */ o(((e) => {
	function t(e, t) {
		var n = e.length;
		for (e.push(t); 0 < n;) {
			var r = n - 1 >>> 1, a = e[r];
			if (0 < i(a, t)) e[r] = t, e[n] = a, n = r;
			else break;
		}
	}
	function n(e) {
		return e.length === 0 ? null : e[0];
	}
	function r(e) {
		if (e.length === 0) return null;
		var t = e[0], n = e.pop();
		if (n !== t) {
			e[0] = n;
			for (var r = 0, a = e.length, o = a >>> 1; r < o;) {
				var s = 2 * (r + 1) - 1, c = e[s], l = s + 1, u = e[l];
				if (0 > i(c, n)) l < a && 0 > i(u, c) ? (e[r] = u, e[l] = n, r = l) : (e[r] = c, e[s] = n, r = s);
				else if (l < a && 0 > i(u, n)) e[r] = u, e[l] = n, r = l;
				else break;
			}
		}
		return t;
	}
	function i(e, t) {
		var n = e.sortIndex - t.sortIndex;
		return n === 0 ? e.id - t.id : n;
	}
	if (e.unstable_now = void 0, typeof performance == "object" && typeof performance.now == "function") {
		var a = performance;
		e.unstable_now = function() {
			return a.now();
		};
	} else {
		var o = Date, s = o.now();
		e.unstable_now = function() {
			return o.now() - s;
		};
	}
	var c = [], l = [], u = 1, d = null, f = 3, p = !1, m = !1, h = !1, g = !1, _ = typeof setTimeout == "function" ? setTimeout : null, v = typeof clearTimeout == "function" ? clearTimeout : null, y = typeof setImmediate < "u" ? setImmediate : null;
	function b(e) {
		for (var i = n(l); i !== null;) {
			if (i.callback === null) r(l);
			else if (i.startTime <= e) r(l), i.sortIndex = i.expirationTime, t(c, i);
			else break;
			i = n(l);
		}
	}
	function x(e) {
		if (h = !1, b(e), !m) {
			if (n(c) !== null) m = !0, S || (S = !0, O());
			else {
				var t = n(l);
				t !== null && ee(x, t.startTime - e);
			}
		}
	}
	var S = !1, C = -1, w = 5, T = -1;
	function E() {
		return g ? !0 : !(e.unstable_now() - T < w);
	}
	function D() {
		if (g = !1, S) {
			var t = e.unstable_now();
			T = t;
			var i = !0;
			try {
				e: {
					m = !1, h && (h = !1, v(C), C = -1), p = !0;
					var a = f;
					try {
						t: {
							for (b(t), d = n(c); d !== null && !(d.expirationTime > t && E());) {
								var o = d.callback;
								if (typeof o == "function") {
									d.callback = null, f = d.priorityLevel;
									var s = o(d.expirationTime <= t);
									if (t = e.unstable_now(), typeof s == "function") {
										d.callback = s, b(t), i = !0;
										break t;
									}
									d === n(c) && r(c), b(t);
								} else r(c);
								d = n(c);
							}
							if (d !== null) i = !0;
							else {
								var u = n(l);
								u !== null && ee(x, u.startTime - t), i = !1;
							}
						}
						break e;
					} finally {
						d = null, f = a, p = !1;
					}
					i = void 0;
				}
			} finally {
				i ? O() : S = !1;
			}
		}
	}
	var O;
	if (typeof y == "function") O = function() {
		y(D);
	};
	else if (typeof MessageChannel < "u") {
		var k = new MessageChannel(), A = k.port2;
		k.port1.onmessage = D, O = function() {
			A.postMessage(null);
		};
	} else O = function() {
		_(D, 0);
	};
	function ee(t, n) {
		C = _(function() {
			t(e.unstable_now());
		}, n);
	}
	e.unstable_IdlePriority = 5, e.unstable_ImmediatePriority = 1, e.unstable_LowPriority = 4, e.unstable_NormalPriority = 3, e.unstable_Profiling = null, e.unstable_UserBlockingPriority = 2, e.unstable_cancelCallback = function(e) {
		e.callback = null;
	}, e.unstable_forceFrameRate = function(e) {
		0 > e || 125 < e ? console.error("forceFrameRate takes a positive int between 0 and 125, forcing frame rates higher than 125 fps is not supported") : w = 0 < e ? Math.floor(1e3 / e) : 5;
	}, e.unstable_getCurrentPriorityLevel = function() {
		return f;
	}, e.unstable_next = function(e) {
		switch (f) {
			case 1:
			case 2:
			case 3:
				var t = 3;
				break;
			default: t = f;
		}
		var n = f;
		f = t;
		try {
			return e();
		} finally {
			f = n;
		}
	}, e.unstable_requestPaint = function() {
		g = !0;
	}, e.unstable_runWithPriority = function(e, t) {
		switch (e) {
			case 1:
			case 2:
			case 3:
			case 4:
			case 5: break;
			default: e = 3;
		}
		var n = f;
		f = e;
		try {
			return t();
		} finally {
			f = n;
		}
	}, e.unstable_scheduleCallback = function(r, i, a) {
		var o = e.unstable_now();
		switch (typeof a == "object" && a ? (a = a.delay, a = typeof a == "number" && 0 < a ? o + a : o) : a = o, r) {
			case 1:
				var s = -1;
				break;
			case 2:
				s = 250;
				break;
			case 5:
				s = 0x3fffffff;
				break;
			case 4:
				s = 1e4;
				break;
			default: s = 5e3;
		}
		return s = a + s, r = {
			id: u++,
			callback: i,
			priorityLevel: r,
			startTime: a,
			expirationTime: s,
			sortIndex: -1
		}, a > o ? (r.sortIndex = a, t(l, r), n(c) === null && r === n(l) && (h ? (v(C), C = -1) : h = !0, ee(x, a - o))) : (r.sortIndex = s, t(c, r), m || p || (m = !0, S || (S = !0, O()))), r;
	}, e.unstable_shouldYield = E, e.unstable_wrapCallback = function(e) {
		var t = f;
		return function() {
			var n = f;
			f = t;
			try {
				return e.apply(this, arguments);
			} finally {
				f = n;
			}
		};
	};
})), f = /* @__PURE__ */ o(((e, t) => {
	t.exports = d();
})), p = /* @__PURE__ */ o(((e) => {
	var t = u();
	function n(e) {
		var t = "https://react.dev/errors/" + e;
		if (1 < arguments.length) {
			t += "?args[]=" + encodeURIComponent(arguments[1]);
			for (var n = 2; n < arguments.length; n++) t += "&args[]=" + encodeURIComponent(arguments[n]);
		}
		return "Minified React error #" + e + "; visit " + t + " for the full message or use the non-minified dev environment for full errors and additional helpful warnings.";
	}
	function r() {}
	var i = {
		d: {
			f: r,
			r: function() {
				throw Error(n(522));
			},
			D: r,
			C: r,
			L: r,
			m: r,
			X: r,
			S: r,
			M: r
		},
		p: 0,
		findDOMNode: null
	}, a = Symbol.for("react.portal"), o = Symbol.for("react.recoverable"), s = Symbol.for("react.optimistic_key");
	function c(e, t, n) {
		var r = 3 < arguments.length && arguments[3] !== void 0 ? arguments[3] : null;
		return {
			$$typeof: a,
			key: r == null ? null : r === s ? s : "" + r,
			children: e,
			containerInfo: t,
			implementation: n
		};
	}
	var l = t.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE;
	function d(e, t) {
		if (e === "font") return "";
		if (typeof t == "string") return t === "use-credentials" ? t : "";
	}
	e.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE = i, e.browser = function(e) {
		return {
			$$typeof: o,
			_reason: e
		};
	}, e.createPortal = function(e, t) {
		var r = 2 < arguments.length && arguments[2] !== void 0 ? arguments[2] : null;
		if (!t || t.nodeType !== 1 && t.nodeType !== 9 && t.nodeType !== 11) throw Error(n(299));
		return c(e, t, null, r);
	}, e.flushSync = function(e) {
		var t = l.T, n = i.p;
		try {
			if (l.T = null, i.p = 2, e) return e();
		} finally {
			l.T = t, i.p = n, i.d.f();
		}
	}, e.preconnect = function(e, t) {
		typeof e == "string" && (t ? (t = t.crossOrigin, t = typeof t == "string" ? t === "use-credentials" ? t : "" : void 0) : t = null, i.d.C(e, t));
	}, e.prefetchDNS = function(e) {
		typeof e == "string" && i.d.D(e);
	}, e.preinit = function(e, t) {
		if (typeof e == "string" && t && typeof t.as == "string") {
			var n = t.as, r = d(n, t.crossOrigin), a = typeof t.integrity == "string" ? t.integrity : void 0, o = typeof t.fetchPriority == "string" ? t.fetchPriority : void 0;
			n === "style" ? i.d.S(e, typeof t.precedence == "string" ? t.precedence : void 0, {
				crossOrigin: r,
				integrity: a,
				fetchPriority: o
			}) : n === "script" && i.d.X(e, {
				crossOrigin: r,
				integrity: a,
				fetchPriority: o,
				nonce: typeof t.nonce == "string" ? t.nonce : void 0
			});
		}
	}, e.preinitModule = function(e, t) {
		if (typeof e == "string") {
			if (typeof t == "object" && t) {
				if (t.as == null || t.as === "script") {
					var n = d(t.as, t.crossOrigin);
					i.d.M(e, {
						crossOrigin: n,
						integrity: typeof t.integrity == "string" ? t.integrity : void 0,
						nonce: typeof t.nonce == "string" ? t.nonce : void 0,
						fetchPriority: typeof t.fetchPriority == "string" ? t.fetchPriority : void 0
					});
				}
			} else t ?? i.d.M(e);
		}
	}, e.preload = function(e, t) {
		if (typeof e == "string" && typeof t == "object" && t && typeof t.as == "string") {
			var n = t.as, r = d(n, t.crossOrigin);
			i.d.L(e, n, {
				crossOrigin: r,
				integrity: typeof t.integrity == "string" ? t.integrity : void 0,
				nonce: typeof t.nonce == "string" ? t.nonce : void 0,
				type: typeof t.type == "string" ? t.type : void 0,
				fetchPriority: typeof t.fetchPriority == "string" ? t.fetchPriority : void 0,
				referrerPolicy: typeof t.referrerPolicy == "string" ? t.referrerPolicy : void 0,
				imageSrcSet: typeof t.imageSrcSet == "string" ? t.imageSrcSet : void 0,
				imageSizes: typeof t.imageSizes == "string" ? t.imageSizes : void 0,
				media: typeof t.media == "string" ? t.media : void 0
			});
		}
	}, e.preloadModule = function(e, t) {
		if (typeof e == "string") {
			if (t) {
				var n = d(t.as, t.crossOrigin);
				i.d.m(e, {
					as: typeof t.as == "string" && t.as !== "script" ? t.as : void 0,
					crossOrigin: n,
					integrity: typeof t.integrity == "string" ? t.integrity : void 0,
					nonce: typeof t.nonce == "string" ? t.nonce : void 0,
					fetchPriority: typeof t.fetchPriority == "string" ? t.fetchPriority : void 0
				});
			} else i.d.m(e);
		}
	}, e.requestFormReset = function(e) {
		i.d.r(e);
	}, e.unstable_batchedUpdates = function(e, t) {
		return e(t);
	}, e.useFormState = function(e, t, n) {
		return l.H.useFormState(e, t, n);
	}, e.useFormStatus = function() {
		return l.H.useHostTransitionStatus();
	}, e.version = "19.3.1";
})), m = /* @__PURE__ */ o(((e, t) => {
	function n() {
		if (typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ < "u" && typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE == "function") try {
			__REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(n);
		} catch (e) {
			console.error(e);
		}
	}
	n(), t.exports = p();
})), h = /* @__PURE__ */ o(((e) => {
	var t = f(), n = u(), r = m();
	function i(e) {
		var t = "https://react.dev/errors/" + e;
		if (1 < arguments.length) {
			t += "?args[]=" + encodeURIComponent(arguments[1]);
			for (var n = 2; n < arguments.length; n++) t += "&args[]=" + encodeURIComponent(arguments[n]);
		}
		return "Minified React error #" + e + "; visit " + t + " for the full message or use the non-minified dev environment for full errors and additional helpful warnings.";
	}
	function a(e) {
		return !(!e || e.nodeType !== 1 && e.nodeType !== 9 && e.nodeType !== 11);
	}
	function o(e) {
		for (var t = e, n = t; n && !n.alternate;) t = n, t.flags & 4098 && (e = t.return), n = t.return;
		for (; t.return;) t = t.return;
		return t.tag === 3 ? e : null;
	}
	function s(e) {
		if (e.tag === 13) {
			var t = e.memoizedState;
			if (t === null && (e = e.alternate, e !== null && (t = e.memoizedState)), t !== null) return t.dehydrated;
		}
		return null;
	}
	function c(e) {
		if (e.tag === 31) {
			var t = e.memoizedState;
			if (t === null && (e = e.alternate, e !== null && (t = e.memoizedState)), t !== null) return t.dehydrated;
		}
		return null;
	}
	function l(e) {
		if (o(e) !== e) throw Error(i(188));
	}
	function d(e) {
		var t = e.alternate;
		if (!t) {
			if (t = o(e), t === null) throw Error(i(188));
			return t === e ? e : null;
		}
		for (var n = e, r = t;;) {
			var a = n.return;
			if (a === null) break;
			var s = a.alternate;
			if (s === null) {
				if (r = a.return, r !== null) {
					n = r;
					continue;
				}
				break;
			}
			if (a.child === s.child) {
				for (s = a.child; s;) {
					if (s === n) return l(a), e;
					if (s === r) return l(a), t;
					s = s.sibling;
				}
				throw Error(i(188));
			}
			if (n.return !== r.return) n = a, r = s;
			else {
				for (var c = !1, u = a.child; u;) {
					if (u === n) {
						c = !0, n = a, r = s;
						break;
					}
					if (u === r) {
						c = !0, r = a, n = s;
						break;
					}
					u = u.sibling;
				}
				if (!c) {
					for (u = s.child; u;) {
						if (u === n) {
							c = !0, n = s, r = a;
							break;
						}
						if (u === r) {
							c = !0, r = s, n = a;
							break;
						}
						u = u.sibling;
					}
					if (!c) throw Error(i(189));
				}
			}
			if (n.alternate !== r) throw Error(i(190));
		}
		if (n.tag !== 3) throw Error(i(188));
		return n.stateNode.current === n ? e : t;
	}
	function p(e) {
		var t = e.tag;
		if (t === 5 || t === 26 || t === 27 || t === 6) return e;
		for (e = e.child; e !== null;) {
			if (t = p(e), t !== null) return t;
			e = e.sibling;
		}
		return null;
	}
	function h(e, t, n, r, i, a) {
		for (; e !== null;) {
			if ((e.tag === 5 || e.tag === 27 || e.tag === 6) && n(e, r, i, a) || (e.tag !== 22 || e.memoizedState === null) && (t || e.tag !== 5 && e.tag !== 27) && h(e.child, t, n, r, i, a)) return !0;
			e = e.sibling;
		}
		return !1;
	}
	function g(e) {
		for (e = e.return; e !== null;) {
			if (e.tag === 3 || e.tag === 5 || e.tag === 27) return e;
			e = e.return;
		}
		return null;
	}
	function _(e) {
		var t = !1;
		for (e = e.return; e !== null && (e.tag === 4 && (t = !0), e.tag !== 3 && e.tag !== 5 && e.tag !== 27);) e = e.return;
		return t;
	}
	function v(e) {
		var t = [null, null], n = g(e);
		return n === null || y(t, e, n.child, { foundSelf: !1 }), t;
	}
	function y(e, t, n, r) {
		for (; n !== null;) {
			if (n === t) r.foundSelf = !0;
			else if (n.tag === 5 || n.tag === 27 || n.tag === 6) {
				if (r.foundSelf) return e[1] = n, !0;
				e[0] = n;
			} else if ((n.tag !== 22 || n.memoizedState === null) && y(e, t, n.child, r)) return !0;
			n = n.sibling;
		}
		return !1;
	}
	function b(e) {
		switch (e.tag) {
			case 5:
			case 27:
			case 6: return e.stateNode;
			case 3: return e.stateNode.containerInfo;
			default: throw Error(i(559));
		}
	}
	var x = null, S = null;
	function C(e, t, n) {
		return e === n || e === t && (x = e, !0);
	}
	function w(e, t, n) {
		return e === n ? (S = e, !1) : e === t && (S !== null && (x = e), !0);
	}
	function T(e) {
		if (e === null) return null;
		do
			e = e === null ? null : e.return;
		while (e && e.tag !== 5 && e.tag !== 27 && e.tag !== 3);
		return e || null;
	}
	function E(e, t, n) {
		for (var r = 0, i = e; i; i = n(i)) r++;
		i = 0;
		for (var a = t; a; a = n(a)) i++;
		for (; 0 < r - i;) e = n(e), r--;
		for (; 0 < i - r;) t = n(t), i--;
		for (; r--;) {
			if (e === t || t !== null && e === t.alternate) return e;
			e = n(e), t = n(t);
		}
		return null;
	}
	var D = Object.assign, O = Symbol.for("react.element"), k = Symbol.for("react.transitional.element"), A = Symbol.for("react.portal"), ee = Symbol.for("react.fragment"), te = Symbol.for("react.strict_mode"), j = Symbol.for("react.profiler"), M = Symbol.for("react.consumer"), N = Symbol.for("react.context"), ne = Symbol.for("react.forward_ref"), re = Symbol.for("react.suspense"), ie = Symbol.for("react.suspense_list"), ae = Symbol.for("react.memo"), oe = Symbol.for("react.lazy"), se = Symbol.for("react.activity"), ce = Symbol.for("react.legacy_hidden"), le = Symbol.for("react.memo_cache_sentinel"), ue = Symbol.for("react.view_transition"), de = Symbol.for("react.recoverable"), fe = Symbol.iterator;
	function pe(e) {
		return typeof e != "object" || !e ? null : (e = fe && e[fe] || e["@@iterator"], typeof e == "function" ? e : null);
	}
	var me = Symbol.for("react.client.reference");
	function he(e) {
		if (e == null) return null;
		if (typeof e == "function") return e.$$typeof === me ? null : e.displayName || e.name || null;
		if (typeof e == "string") return e;
		switch (e) {
			case ee: return "Fragment";
			case j: return "Profiler";
			case te: return "StrictMode";
			case re: return "Suspense";
			case ie: return "SuspenseList";
			case se: return "Activity";
			case ue: return "ViewTransition";
		}
		if (typeof e == "object") switch (e.$$typeof) {
			case A: return "Portal";
			case N: return e.displayName || "Context";
			case M: return (e._context.displayName || "Context") + ".Consumer";
			case ne:
				var t = e.render;
				return e = e.displayName, e ||= (e = t.displayName || t.name || "", e === "" ? "ForwardRef" : "ForwardRef(" + e + ")"), e;
			case ae: return t = e.displayName || null, t === null ? he(e.type) || "Memo" : t;
			case oe:
				t = e._payload, e = e._init;
				try {
					return he(e(t));
				} catch {}
		}
		return null;
	}
	var P = Array.isArray, F = n.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE, I = r.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE, ge = {
		pending: !1,
		data: null,
		method: null,
		action: null
	}, _e = [], ve = -1;
	function ye(e) {
		return { current: e };
	}
	function be(e) {
		0 > ve || (e.current = _e[ve], _e[ve] = null, ve--);
	}
	function L(e, t) {
		ve++, _e[ve] = e.current, e.current = t;
	}
	var xe = ye(null), Se = ye(null), Ce = ye(null), we = ye(null);
	function Te(e, t) {
		switch (L(Ce, t), L(Se, e), L(xe, null), t.nodeType) {
			case 9:
			case 11:
				e = (e = t.documentElement) && (e = e.namespaceURI) ? up(e) : 0;
				break;
			default: if (e = t.tagName, t = t.namespaceURI) t = up(t), e = dp(t, e);
			else switch (e) {
				case "svg":
					e = 1;
					break;
				case "math":
					e = 2;
					break;
				default: e = 0;
			}
		}
		be(xe), L(xe, e);
	}
	function Ee() {
		be(xe), be(Se), be(Ce);
	}
	function De(e) {
		var t = e.memoizedState;
		t !== null && (sh._currentValue = t.memoizedState, L(we, e)), t = xe.current;
		var n = dp(t, e.type);
		t !== n && (L(Se, e), L(xe, n));
	}
	function Oe(e) {
		Se.current === e && (be(xe), be(Se)), we.current === e && (be(we), sh._currentValue = ge);
	}
	var ke, Ae;
	function je(e) {
		if (ke === void 0) try {
			throw Error();
		} catch (e) {
			var t = e.stack.trim().match(/\n( *(at )?)/);
			ke = t && t[1] || "", Ae = -1 < e.stack.indexOf("\n    at") ? " (<anonymous>)" : -1 < e.stack.indexOf("@") ? "@unknown:0:0" : "";
		}
		return "\n" + ke + e + Ae;
	}
	var Me = !1;
	function Ne(e, t) {
		if (!e || Me) return "";
		Me = !0;
		var n = Error.prepareStackTrace;
		Error.prepareStackTrace = void 0;
		try {
			var r = { DetermineComponentFrameRoot: function() {
				try {
					if (t) {
						var n = function() {
							throw Error();
						};
						if (Object.defineProperty(n.prototype, "props", { set: function() {
							throw Error();
						} }), typeof Reflect == "object" && Reflect.construct) {
							try {
								Reflect.construct(n, []);
							} catch (e) {
								var r = e;
							}
							Reflect.construct(e, [], n);
						} else {
							try {
								n.call();
							} catch (e) {
								r = e;
							}
							n = !1;
							try {
								var i = Object.getOwnPropertyDescriptor(e.prototype, "props");
								Object.defineProperty(e.prototype, "props", {
									configurable: !0,
									set: function() {
										throw Error();
									}
								}), n = !0, new e();
							} finally {
								n && (i === void 0 ? delete e.prototype.props : Object.defineProperty(e.prototype, "props", i));
							}
						}
					} else {
						try {
							throw Error();
						} catch (e) {
							r = e;
						}
						(n = e()) && typeof n.catch == "function" && n.catch(function() {});
					}
				} catch (e) {
					if (e && r && typeof e.stack == "string") return [e.stack, r.stack];
				}
				return [null, null];
			} };
			r.DetermineComponentFrameRoot.displayName = "DetermineComponentFrameRoot";
			var i = Object.getOwnPropertyDescriptor(r.DetermineComponentFrameRoot, "name");
			i && i.configurable && Object.defineProperty(r.DetermineComponentFrameRoot, "name", { value: "DetermineComponentFrameRoot" });
			var a = r.DetermineComponentFrameRoot(), o = a[0], s = a[1];
			if (o && s) {
				var c = o.split("\n"), l = s.split("\n");
				for (i = r = 0; r < c.length && !c[r].includes("DetermineComponentFrameRoot");) r++;
				for (; i < l.length && !l[i].includes("DetermineComponentFrameRoot");) i++;
				if (r === c.length || i === l.length) for (r = c.length - 1, i = l.length - 1; 1 <= r && 0 <= i && c[r] !== l[i];) i--;
				for (; 1 <= r && 0 <= i; r--, i--) if (c[r] !== l[i]) {
					if (r !== 1 || i !== 1) do
						if (r--, i--, 0 > i || c[r] !== l[i]) {
							var u = "\n" + c[r].replace(" at new ", " at ");
							return e.displayName && u.includes("<anonymous>") && (u = u.replace("<anonymous>", e.displayName)), u;
						}
					while (1 <= r && 0 <= i);
					break;
				}
			}
		} finally {
			Me = !1, Error.prepareStackTrace = n;
		}
		return (n = e ? e.displayName || e.name : "") ? je(n) : "";
	}
	function Pe(e, t) {
		switch (e.tag) {
			case 26:
			case 27:
			case 5: return je(e.type);
			case 16: return je("Lazy");
			case 13: return e.child !== t && t !== null ? je("Suspense Fallback") : je("Suspense");
			case 19: return je("SuspenseList");
			case 0:
			case 15: return Ne(e.type, !1);
			case 11: return Ne(e.type.render, !1);
			case 1: return Ne(e.type, !0);
			case 31: return je("Activity");
			case 30: return je("ViewTransition");
			default: return "";
		}
	}
	function Fe(e) {
		try {
			var t = "", n = null;
			do
				t += Pe(e, n), n = e, e = e.return;
			while (e);
			return t;
		} catch (e) {
			return "\nError generating stack: " + e.message + "\n" + e.stack;
		}
	}
	var R = Object.prototype.hasOwnProperty, Ie = t.unstable_scheduleCallback, Le = t.unstable_cancelCallback, Re = t.unstable_shouldYield, ze = t.unstable_requestPaint, Be = t.unstable_now, Ve = t.unstable_getCurrentPriorityLevel, He = t.unstable_ImmediatePriority, Ue = t.unstable_UserBlockingPriority, We = t.unstable_NormalPriority, Ge = t.unstable_LowPriority, Ke = t.unstable_IdlePriority, qe = t.log, Je = t.unstable_setDisableYieldValue, Ye = null, Xe = null;
	function Ze(e) {
		if (typeof qe == "function" && Je(e), Xe && typeof Xe.setStrictMode == "function") try {
			Xe.setStrictMode(Ye, e);
		} catch {}
	}
	var Qe = Math.clz32 ? Math.clz32 : tt, $e = Math.log, et = Math.LN2;
	function tt(e) {
		return e >>>= 0, e === 0 ? 32 : 31 - ($e(e) / et | 0) | 0;
	}
	var nt = 256, rt = 262144, it = 4194304;
	function at(e) {
		var t = e & 42;
		if (t !== 0) return t;
		switch (e & -e) {
			case 1: return 1;
			case 2: return 2;
			case 4: return 4;
			case 8: return 8;
			case 16: return 16;
			case 32: return 32;
			case 64: return 64;
			case 128: return 128;
			case 256:
			case 512:
			case 1024:
			case 2048:
			case 4096:
			case 8192:
			case 16384:
			case 32768:
			case 65536:
			case 131072: return e & -e;
			case 262144:
			case 524288:
			case 1048576:
			case 2097152: return e & 3932160;
			case 4194304:
			case 8388608:
			case 16777216:
			case 33554432: return e & 62914560;
			case 67108864: return 67108864;
			case 0x8000000: return 0x8000000;
			case 268435456: return 268435456;
			case 536870912: return 536870912;
			case 0x40000000: return 0;
			default: return e;
		}
	}
	function ot(e, t, n) {
		var r = e.pendingLanes;
		if (r === 0) return 0;
		var i = 0, a = e.suspendedLanes, o = e.pingedLanes;
		e = e.warmLanes;
		var s = r & 0x7ffffff;
		return s === 0 ? (s = r & ~a, s === 0 ? o === 0 ? n || (n = r & ~e, n !== 0 && (i = at(n))) : i = at(o) : i = at(s)) : (r = s & ~a, r === 0 ? (o &= s, o === 0 ? n || (n = s & ~e, n !== 0 && (i = at(n))) : i = at(o)) : i = at(r)), i === 0 ? 0 : t !== 0 && t !== i && (t & a) === 0 && (a = i & -i, n = t & -t, a >= n || a === 32 && n & 4194048) ? t : i;
	}
	function st(e, t) {
		return (e.pendingLanes & ~(e.suspendedLanes & ~e.pingedLanes) & t) === 0;
	}
	function ct(e, t) {
		t & 8 && (t |= t & 32);
		var n = e.entangledLanes;
		if (n !== 0) for (e = e.entanglements, n &= t; 0 < n;) {
			var r = 31 - Qe(n), i = 1 << r;
			t |= e[r], n &= ~i;
		}
		return t;
	}
	function lt(e, t) {
		switch (e) {
			case 1:
			case 2:
			case 4:
			case 8:
			case 64: return t + 250;
			case 16:
			case 32:
			case 128:
			case 256:
			case 512:
			case 1024:
			case 2048:
			case 4096:
			case 8192:
			case 16384:
			case 32768:
			case 65536:
			case 131072:
			case 262144:
			case 524288:
			case 1048576:
			case 2097152: return t + 5e3;
			default: return -1;
		}
	}
	function ut() {
		var e = it;
		return it <<= 1, !(it & 62914560) && (it = 4194304), e;
	}
	function dt(e) {
		for (var t = [], n = 0; 31 > n; n++) t.push(e);
		return t;
	}
	function ft(e, t) {
		e.pendingLanes |= t, t !== 268435456 && (e.suspendedLanes = 0, e.pingedLanes = 0, e.warmLanes = 0);
	}
	function pt(e, t, n, r, i, a) {
		var o = e.pendingLanes;
		e.pendingLanes = n, e.suspendedLanes = 0, e.pingedLanes = 0, e.warmLanes = 0, e.expiredLanes &= n, e.entangledLanes &= n, e.errorRecoveryDisabledLanes &= n, e.shellSuspendCounter = 0;
		var s = e.entanglements, c = e.expirationTimes, l = e.hiddenUpdates;
		for (n = o & ~n; 0 < n;) {
			var u = 31 - Qe(n), d = 1 << u;
			s[u] = 0, c[u] = -1;
			var f = l[u];
			if (f !== null) for (l[u] = null, u = 0; u < f.length; u++) {
				var p = f[u];
				p !== null && (p.lane &= -536870913);
			}
			n &= ~d;
		}
		r !== 0 && mt(e, r, 0), a !== 0 && i === 0 && e.tag !== 0 && (e.suspendedLanes |= a & ~(o & ~t));
	}
	function mt(e, t, n) {
		e.pendingLanes |= t, e.suspendedLanes &= ~t;
		var r = 31 - Qe(t);
		e.entangledLanes |= t, e.entanglements[r] = e.entanglements[r] | 0x40000000 | n & 261930;
	}
	function ht(e, t) {
		var n = e.entangledLanes |= t;
		for (e = e.entanglements; n;) {
			var r = 31 - Qe(n), i = 1 << r;
			i & t | e[r] & t && (e[r] |= t), n &= ~i;
		}
	}
	function gt(e, t) {
		var n = t & -t;
		return n = n & 42 ? 1 : _t(n), (n & (e.suspendedLanes | t)) === 0 ? n : 0;
	}
	function _t(e) {
		switch (e) {
			case 2:
				e = 1;
				break;
			case 8:
				e = 4;
				break;
			case 32:
				e = 16;
				break;
			case 256:
			case 512:
			case 1024:
			case 2048:
			case 4096:
			case 8192:
			case 16384:
			case 32768:
			case 65536:
			case 131072:
			case 262144:
			case 524288:
			case 1048576:
			case 2097152:
			case 4194304:
			case 8388608:
			case 16777216:
			case 33554432:
				e = 128;
				break;
			case 268435456:
				e = 0x8000000;
				break;
			default: e = 0;
		}
		return e;
	}
	function vt(e) {
		return e &= -e, 2 < e ? 8 < e ? e & 0x7ffffff ? 32 : 268435456 : 8 : 2;
	}
	function yt() {
		var e = I.p;
		return e === 0 ? (e = window.event, e === void 0 ? 32 : Ch(e.type)) : e;
	}
	function bt(e, t) {
		var n = I.p;
		try {
			return I.p = e, t();
		} finally {
			I.p = n;
		}
	}
	var xt = Math.random().toString(36).slice(2), St = "__reactFiber$" + xt, Ct = "__reactProps$" + xt, wt = "__reactContainer$" + xt, Tt = "__reactEvents$" + xt, Et = "__reactListeners$" + xt, Dt = "__reactHandles$" + xt, Ot = "__reactResources$" + xt, kt = "__reactMarker$" + xt, At = "__reactLoad$" + xt;
	function jt(e) {
		delete e[St], delete e[Ct], delete e[Et], delete e[Dt];
	}
	function Mt(e) {
		var t;
		if (t = e[St]) return t;
		for (var n = e.parentNode; n;) {
			if (t = n[wt] || n[St]) {
				if (n = t.alternate, t.child !== null || n !== null && n.child !== null) for (e = fm(e); e !== null;) {
					if (n = e[St]) return n;
					e = fm(e);
				}
				return t;
			}
			e = n, n = e.parentNode;
		}
		return null;
	}
	function Nt(e) {
		if (e = e[St] || e[wt]) {
			var t = e.tag;
			if (t === 5 || t === 6 || t === 13 || t === 31 || t === 26 || t === 27 || t === 3) return e;
		}
		return null;
	}
	function Pt(e) {
		var t = e.tag;
		if (t === 5 || t === 26 || t === 27 || t === 6) return e.stateNode;
		throw Error(i(33));
	}
	function Ft(e) {
		var t = e[Ot];
		return t ||= e[Ot] = {
			hoistableStyles: /* @__PURE__ */ new Map(),
			hoistableScripts: /* @__PURE__ */ new Map()
		}, t;
	}
	function It(e) {
		e[kt] = !0;
	}
	function Lt(e) {
		e[At] = void 0;
	}
	var Rt = /* @__PURE__ */ new Set(), zt = {};
	function Bt(e, t) {
		Vt(e, t), Vt(e + "Capture", t);
	}
	function Vt(e, t) {
		for (zt[e] = t, e = 0; e < t.length; e++) Rt.add(t[e]);
	}
	var Ht = RegExp("^[:A-Z_a-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD][:A-Z_a-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD\\-.0-9\\u00B7\\u0300-\\u036F\\u203F-\\u2040]*$"), Ut = {}, Wt = {};
	function Gt(e) {
		return R.call(Wt, e) ? !0 : R.call(Ut, e) ? !1 : Ht.test(e) ? Wt[e] = !0 : (Ut[e] = !0, !1);
	}
	var z = !1;
	function Kt() {
		var e = z;
		return z = !1, e;
	}
	function qt(e, t, n) {
		if (Gt(t)) {
			if (n === null) e.removeAttribute(t);
			else {
				switch (typeof n) {
					case "undefined":
					case "function":
					case "symbol":
						e.removeAttribute(t);
						return;
					case "boolean":
						var r = t.toLowerCase().slice(0, 5);
						if (r !== "data-" && r !== "aria-") {
							e.removeAttribute(t);
							return;
						}
				}
				e.setAttribute(t, n);
			}
		}
	}
	function Jt(e, t, n) {
		if (n === null) e.removeAttribute(t);
		else {
			switch (typeof n) {
				case "undefined":
				case "function":
				case "symbol":
				case "boolean":
					e.removeAttribute(t);
					return;
			}
			e.setAttribute(t, n);
		}
	}
	function Yt(e, t, n, r) {
		if (r === null) e.removeAttribute(n);
		else {
			switch (typeof r) {
				case "undefined":
				case "function":
				case "symbol":
				case "boolean":
					e.removeAttribute(n);
					return;
			}
			e.setAttributeNS(t, n, r);
		}
	}
	function Xt(e) {
		switch (typeof e) {
			case "bigint":
			case "boolean":
			case "number":
			case "string":
			case "undefined":
			case "object": return e;
			default: return "";
		}
	}
	function Zt(e) {
		var t = e.type;
		return (e = e.nodeName) && e.toLowerCase() === "input" && (t === "checkbox" || t === "radio");
	}
	function Qt(e, t, n) {
		var r = Object.getOwnPropertyDescriptor(e.constructor.prototype, t);
		if (!e.hasOwnProperty(t) && r !== void 0 && typeof r.get == "function" && typeof r.set == "function") {
			var i = r.get, a = r.set;
			return Object.defineProperty(e, t, {
				configurable: !0,
				get: function() {
					return i.call(this);
				},
				set: function(e) {
					n = "" + e, a.call(this, e);
				}
			}), Object.defineProperty(e, t, { enumerable: r.enumerable }), {
				getValue: function() {
					return n;
				},
				setValue: function(e) {
					n = "" + e;
				},
				stopTracking: function() {
					e._valueTracker = null, delete e[t];
				}
			};
		}
	}
	function $t(e) {
		if (!e._valueTracker) {
			var t = Zt(e) ? "checked" : "value";
			e._valueTracker = Qt(e, t, "" + e[t]);
		}
	}
	function en(e) {
		if (!e) return !1;
		var t = e._valueTracker;
		if (!t) return !0;
		var n = t.getValue(), r = "";
		return e && (r = Zt(e) ? e.checked ? "true" : "false" : e.value), e = r, e !== n && (t.setValue(e), !0);
	}
	var tn = /[\n"\\]/g;
	function nn(e) {
		return e.replace(tn, function(e) {
			return "\\" + e.charCodeAt(0).toString(16) + " ";
		});
	}
	function rn(e, t, n, r, i, a, o, s) {
		e.name = "", o != null && typeof o != "function" && typeof o != "symbol" && typeof o != "boolean" ? e.type = o : e.removeAttribute("type"), t == null ? o !== "submit" && o !== "reset" || e.removeAttribute("value") : o === "number" ? (t === 0 && e.value === "" || e.value != t) && (e.value = "" + Xt(t)) : e.value !== "" + Xt(t) && (e.value = "" + Xt(t)), t == null ? n == null ? r != null && e.removeAttribute("value") : on(e, Xt(n)) : o === "number" && e.value == t ? on(e, Xt(e.value)) : on(e, Xt(t)), i == null && a != null && (e.defaultChecked = !!a), i != null && (e.checked = i && typeof i != "function" && typeof i != "symbol"), s != null && typeof s != "function" && typeof s != "symbol" && typeof s != "boolean" ? e.name = "" + Xt(s) : e.removeAttribute("name");
	}
	function an(e, t, n, r, i, a, o, s) {
		if (a != null && typeof a != "function" && typeof a != "symbol" && typeof a != "boolean" && (e.type = a), t != null || n != null) {
			if (!(a !== "submit" && a !== "reset" || t != null)) {
				$t(e);
				return;
			}
			n = n == null ? "" : "" + Xt(n), t = t == null ? n : "" + Xt(t), s || t === e.value || (e.value = t), e.defaultValue = t;
		}
		r ??= i, r = typeof r != "function" && typeof r != "symbol" && !!r, e.checked = s ? e.checked : !!r, e.defaultChecked = !!r, o != null && typeof o != "function" && typeof o != "symbol" && typeof o != "boolean" && (e.name = o), $t(e);
	}
	function on(e, t) {
		e.defaultValue !== "" + t && (e.defaultValue = "" + t);
	}
	function sn(e, t, n, r) {
		if (e = e.options, t) {
			t = {};
			for (var i = 0; i < n.length; i++) t["$" + n[i]] = !0;
			for (n = 0; n < e.length; n++) i = t.hasOwnProperty("$" + e[n].value), e[n].selected !== i && (e[n].selected = i), i && r && (e[n].defaultSelected = !0);
		} else {
			for (n = "" + Xt(n), t = null, i = 0; i < e.length; i++) {
				if (e[i].value === n) {
					e[i].selected = !0, r && (e[i].defaultSelected = !0);
					return;
				}
				t !== null || e[i].disabled || (t = e[i]);
			}
			t !== null && (t.selected = !0);
		}
	}
	function cn(e, t, n) {
		t != null && (t = "" + Xt(t), t !== e.value && (e.value = t), n == null) ? e.defaultValue !== t && (e.defaultValue = t) : e.defaultValue = n == null ? "" : "" + Xt(n);
	}
	function ln(e, t, n, r) {
		if (t == null) {
			if (r != null) {
				if (n != null) throw Error(i(92));
				if (P(r)) {
					if (1 < r.length) throw Error(i(93));
					r = r[0];
				}
				n = r;
			}
			n ??= "", t = n;
		}
		n = Xt(t), e.defaultValue = n, r = e.textContent, r === n && r !== "" && r !== null && (e.value = r), $t(e);
	}
	function un(e, t) {
		if (t) {
			var n = e.firstChild;
			if (n && n === e.lastChild && n.nodeType === 3) {
				n.nodeValue = t;
				return;
			}
		}
		e.textContent = t;
	}
	var dn = new Set("animationIterationCount aspectRatio borderImageOutset borderImageSlice borderImageWidth boxFlex boxFlexGroup boxOrdinalGroup columnCount columns flex flexGrow flexPositive flexShrink flexNegative flexOrder gridArea gridRow gridRowEnd gridRowSpan gridRowStart gridColumn gridColumnEnd gridColumnSpan gridColumnStart fontWeight lineClamp lineHeight opacity order orphans scale tabSize widows zIndex zoom fillOpacity floodOpacity stopOpacity strokeDasharray strokeDashoffset strokeMiterlimit strokeOpacity strokeWidth MozAnimationIterationCount MozBoxFlex MozBoxFlexGroup MozLineClamp msAnimationIterationCount msFlex msZoom msFlexGrow msFlexNegative msFlexOrder msFlexPositive msFlexShrink msGridColumn msGridColumnSpan msGridRow msGridRowSpan WebkitAnimationIterationCount WebkitBoxFlex WebKitBoxFlexGroup WebkitBoxOrdinalGroup WebkitColumnCount WebkitColumns WebkitFlex WebkitFlexGrow WebkitFlexPositive WebkitFlexShrink WebkitLineClamp".split(" "));
	function fn(e, t, n) {
		var r = t.indexOf("--") === 0;
		n == null || typeof n == "boolean" || n === "" ? r ? e.setProperty(t, "") : t === "float" ? e.cssFloat = "" : e[t] = "" : r ? e.setProperty(t, n) : typeof n != "number" || n === 0 || dn.has(t) ? t === "float" ? e.cssFloat = n : e[t] = ("" + n).trim() : e[t] = n + "px";
	}
	function pn(e, t, n) {
		if (t != null && typeof t != "object") throw Error(i(62));
		if (e = e.style, n != null) {
			for (var r in n) !n.hasOwnProperty(r) || t != null && t.hasOwnProperty(r) || (r.indexOf("--") === 0 ? e.setProperty(r, "") : r === "float" ? e.cssFloat = "" : e[r] = "", z = !0);
			for (var a in t) r = t[a], t.hasOwnProperty(a) && n[a] !== r && (fn(e, a, r), z = !0);
		} else for (var o in t) t.hasOwnProperty(o) && fn(e, o, t[o]);
	}
	function mn(e) {
		if (e.indexOf("-") === -1) return !1;
		switch (e) {
			case "annotation-xml":
			case "color-profile":
			case "font-face":
			case "font-face-src":
			case "font-face-uri":
			case "font-face-format":
			case "font-face-name":
			case "missing-glyph": return !1;
			default: return !0;
		}
	}
	var hn = /* @__PURE__ */ new Map([
		["acceptCharset", "accept-charset"],
		["htmlFor", "for"],
		["httpEquiv", "http-equiv"],
		["crossOrigin", "crossorigin"],
		["accentHeight", "accent-height"],
		["alignmentBaseline", "alignment-baseline"],
		["arabicForm", "arabic-form"],
		["baselineShift", "baseline-shift"],
		["capHeight", "cap-height"],
		["clipPath", "clip-path"],
		["clipRule", "clip-rule"],
		["colorInterpolation", "color-interpolation"],
		["colorInterpolationFilters", "color-interpolation-filters"],
		["colorProfile", "color-profile"],
		["colorRendering", "color-rendering"],
		["dominantBaseline", "dominant-baseline"],
		["enableBackground", "enable-background"],
		["fillOpacity", "fill-opacity"],
		["fillRule", "fill-rule"],
		["floodColor", "flood-color"],
		["floodOpacity", "flood-opacity"],
		["fontFamily", "font-family"],
		["fontSize", "font-size"],
		["fontSizeAdjust", "font-size-adjust"],
		["fontStretch", "font-stretch"],
		["fontStyle", "font-style"],
		["fontVariant", "font-variant"],
		["fontWeight", "font-weight"],
		["glyphName", "glyph-name"],
		["glyphOrientationHorizontal", "glyph-orientation-horizontal"],
		["glyphOrientationVertical", "glyph-orientation-vertical"],
		["horizAdvX", "horiz-adv-x"],
		["horizOriginX", "horiz-origin-x"],
		["imageRendering", "image-rendering"],
		["letterSpacing", "letter-spacing"],
		["lightingColor", "lighting-color"],
		["markerEnd", "marker-end"],
		["markerMid", "marker-mid"],
		["markerStart", "marker-start"],
		["maskType", "mask-type"],
		["overlinePosition", "overline-position"],
		["overlineThickness", "overline-thickness"],
		["paintOrder", "paint-order"],
		["panose-1", "panose-1"],
		["pointerEvents", "pointer-events"],
		["renderingIntent", "rendering-intent"],
		["shapeRendering", "shape-rendering"],
		["stopColor", "stop-color"],
		["stopOpacity", "stop-opacity"],
		["strikethroughPosition", "strikethrough-position"],
		["strikethroughThickness", "strikethrough-thickness"],
		["strokeDasharray", "stroke-dasharray"],
		["strokeDashoffset", "stroke-dashoffset"],
		["strokeLinecap", "stroke-linecap"],
		["strokeLinejoin", "stroke-linejoin"],
		["strokeMiterlimit", "stroke-miterlimit"],
		["strokeOpacity", "stroke-opacity"],
		["strokeWidth", "stroke-width"],
		["textAnchor", "text-anchor"],
		["textDecoration", "text-decoration"],
		["textRendering", "text-rendering"],
		["transformOrigin", "transform-origin"],
		["underlinePosition", "underline-position"],
		["underlineThickness", "underline-thickness"],
		["unicodeBidi", "unicode-bidi"],
		["unicodeRange", "unicode-range"],
		["unitsPerEm", "units-per-em"],
		["vAlphabetic", "v-alphabetic"],
		["vHanging", "v-hanging"],
		["vIdeographic", "v-ideographic"],
		["vMathematical", "v-mathematical"],
		["vectorEffect", "vector-effect"],
		["vertAdvY", "vert-adv-y"],
		["vertOriginX", "vert-origin-x"],
		["vertOriginY", "vert-origin-y"],
		["wordSpacing", "word-spacing"],
		["writingMode", "writing-mode"],
		["xmlnsXlink", "xmlns:xlink"],
		["xHeight", "x-height"]
	]), gn = /^[\u0000-\u001F ]*j[\r\n\t]*a[\r\n\t]*v[\r\n\t]*a[\r\n\t]*s[\r\n\t]*c[\r\n\t]*r[\r\n\t]*i[\r\n\t]*p[\r\n\t]*t[\r\n\t]*:/i;
	function _n(e) {
		return gn.test("" + e) ? "javascript:throw new Error('React has blocked a javascript: URL as a security precaution.')" : e;
	}
	function vn() {}
	var yn = null;
	function bn(e) {
		return e = e.target || e.srcElement || window, e.correspondingUseElement && (e = e.correspondingUseElement), e.nodeType === 3 ? e.parentNode : e;
	}
	var xn = null, Sn = null;
	function Cn(e) {
		var t = Nt(e);
		if (t && (e = t.stateNode)) {
			var n = e[Ct] || null;
			switch (e = t.stateNode, t.type) {
				case "input":
					if (rn(e, n.value, n.defaultValue, n.defaultValue, n.checked, n.defaultChecked, n.type, n.name), t = n.name, n.type === "radio" && t != null) {
						for (n = e; n.parentNode;) n = n.parentNode;
						for (n = n.querySelectorAll("input[name=\"" + nn("" + t) + "\"][type=\"radio\"]"), t = 0; t < n.length; t++) {
							var r = n[t];
							if (r !== e && r.form === e.form) {
								var a = r[Ct] || null;
								if (!a) throw Error(i(90));
								rn(r, a.value, a.defaultValue, a.defaultValue, a.checked, a.defaultChecked, a.type, a.name);
							}
						}
						for (t = 0; t < n.length; t++) r = n[t], r.form === e.form && en(r);
					}
					break;
				case "textarea":
					cn(e, n.value, n.defaultValue);
					break;
				case "select": t = n.value, t != null && sn(e, !!n.multiple, t, !1);
			}
		}
	}
	var wn = !1;
	function Tn(e, t, n) {
		if (wn) return e(t, n);
		wn = !0;
		try {
			return e(t);
		} finally {
			if (wn = !1, (xn !== null || Sn !== null) && (zd(), xn && (t = xn, e = Sn, Sn = xn = null, Cn(t), e))) for (t = 0; t < e.length; t++) Cn(e[t]);
		}
	}
	function En(e, t) {
		var n = e.stateNode;
		if (n === null) return null;
		var r = n[Ct] || null;
		if (r === null) return null;
		switch (n = r[t], t) {
			case "onClick":
			case "onClickCapture":
			case "onDoubleClick":
			case "onDoubleClickCapture":
			case "onMouseDown":
			case "onMouseDownCapture":
			case "onMouseMove":
			case "onMouseMoveCapture":
			case "onMouseUp":
			case "onMouseUpCapture":
			case "onMouseEnter":
				(r = !r.disabled) || (e = e.type, r = e !== "button" && e !== "input" && e !== "select" && e !== "textarea"), e = !r;
				break;
			default: e = !1;
		}
		if (e) return null;
		if (n && typeof n != "function") throw Error(i(231, t, typeof n));
		return n;
	}
	var Dn = typeof window < "u" && window.document !== void 0 && window.document.createElement !== void 0, On = !1;
	if (Dn) try {
		var kn = {};
		Object.defineProperty(kn, "passive", { get: function() {
			On = !0;
		} }), window.addEventListener("test", kn, kn), window.removeEventListener("test", kn, kn);
	} catch {
		On = !1;
	}
	var An = null, jn = null, Mn = null;
	function Nn() {
		if (Mn) return Mn;
		var e, t = jn, n = t.length, r, i = "value" in An ? An.value : An.textContent, a = i.length;
		for (e = 0; e < n && t[e] === i[e]; e++);
		var o = n - e;
		for (r = 1; r <= o && t[n - r] === i[a - r]; r++);
		return Mn = i.slice(e, 1 < r ? 1 - r : void 0);
	}
	function Pn(e) {
		var t = e.keyCode;
		return "charCode" in e ? (e = e.charCode, e === 0 && t === 13 && (e = 13)) : e = t, e === 10 && (e = 13), 32 <= e || e === 13 ? e : 0;
	}
	function Fn() {
		return !0;
	}
	function In() {
		return !1;
	}
	function Ln(e) {
		function t(t, n, r, i, a) {
			for (var o in this._reactName = t, this._targetInst = r, this.type = n, this.nativeEvent = i, this.target = a, this.currentTarget = null, e) e.hasOwnProperty(o) && (t = e[o], this[o] = t ? t(i) : i[o]);
			return this.isDefaultPrevented = (i.defaultPrevented == null ? !1 === i.returnValue : i.defaultPrevented) ? Fn : In, this.isPropagationStopped = In, this;
		}
		return D(t.prototype, {
			preventDefault: function() {
				this.defaultPrevented = !0;
				var e = this.nativeEvent;
				e && (e.preventDefault ? e.preventDefault() : typeof e.returnValue != "unknown" && (e.returnValue = !1), this.isDefaultPrevented = Fn);
			},
			stopPropagation: function() {
				var e = this.nativeEvent;
				e && (e.stopPropagation ? e.stopPropagation() : typeof e.cancelBubble != "unknown" && (e.cancelBubble = !0), this.isPropagationStopped = Fn);
			},
			persist: function() {},
			isPersistent: Fn
		}), t;
	}
	var Rn = {
		eventPhase: 0,
		bubbles: 0,
		cancelable: 0,
		timeStamp: function(e) {
			return e.timeStamp || Date.now();
		},
		defaultPrevented: 0,
		isTrusted: 0
	}, zn = Ln(Rn), Bn = D({}, Rn, {
		view: 0,
		detail: 0
	}), Vn = Ln(Bn), Hn, Un, Wn, Gn = D({}, Bn, {
		screenX: 0,
		screenY: 0,
		clientX: 0,
		clientY: 0,
		pageX: 0,
		pageY: 0,
		ctrlKey: 0,
		shiftKey: 0,
		altKey: 0,
		metaKey: 0,
		getModifierState: nr,
		button: 0,
		buttons: 0,
		relatedTarget: function(e) {
			return e.relatedTarget === void 0 ? e.fromElement === e.srcElement ? e.toElement : e.fromElement : e.relatedTarget;
		},
		movementX: function(e) {
			return "movementX" in e ? e.movementX : (e !== Wn && (Wn && e.type === "mousemove" ? (Hn = e.screenX - Wn.screenX, Un = e.screenY - Wn.screenY) : Un = Hn = 0, Wn = e), Hn);
		},
		movementY: function(e) {
			return "movementY" in e ? e.movementY : Un;
		}
	}), Kn = Ln(Gn), qn = Ln(D({}, Gn, { dataTransfer: 0 })), Jn = Ln(D({}, Bn, { relatedTarget: 0 })), Yn = Ln(D({}, Rn, {
		animationName: 0,
		elapsedTime: 0,
		pseudoElement: 0
	})), Xn = Ln(D({}, Rn, { clipboardData: function(e) {
		return "clipboardData" in e ? e.clipboardData : window.clipboardData;
	} })), Zn = Ln(D({}, Rn, { data: 0 })), Qn = {
		Esc: "Escape",
		Spacebar: " ",
		Left: "ArrowLeft",
		Up: "ArrowUp",
		Right: "ArrowRight",
		Down: "ArrowDown",
		Del: "Delete",
		Win: "OS",
		Menu: "ContextMenu",
		Apps: "ContextMenu",
		Scroll: "ScrollLock",
		MozPrintableKey: "Unidentified"
	}, $n = {
		8: "Backspace",
		9: "Tab",
		12: "Clear",
		13: "Enter",
		16: "Shift",
		17: "Control",
		18: "Alt",
		19: "Pause",
		20: "CapsLock",
		27: "Escape",
		32: " ",
		33: "PageUp",
		34: "PageDown",
		35: "End",
		36: "Home",
		37: "ArrowLeft",
		38: "ArrowUp",
		39: "ArrowRight",
		40: "ArrowDown",
		45: "Insert",
		46: "Delete",
		112: "F1",
		113: "F2",
		114: "F3",
		115: "F4",
		116: "F5",
		117: "F6",
		118: "F7",
		119: "F8",
		120: "F9",
		121: "F10",
		122: "F11",
		123: "F12",
		144: "NumLock",
		145: "ScrollLock",
		224: "Meta"
	}, er = {
		Alt: "altKey",
		Control: "ctrlKey",
		Meta: "metaKey",
		Shift: "shiftKey"
	};
	function tr(e) {
		var t = this.nativeEvent;
		return t.getModifierState ? t.getModifierState(e) : (e = er[e]) ? !!t[e] : !1;
	}
	function nr() {
		return tr;
	}
	var rr = Ln(D({}, Bn, {
		key: function(e) {
			if (e.key) {
				var t = Qn[e.key] || e.key;
				if (t !== "Unidentified") return t;
			}
			return e.type === "keypress" ? (e = Pn(e), e === 13 ? "Enter" : String.fromCharCode(e)) : e.type === "keydown" || e.type === "keyup" ? $n[e.keyCode] || "Unidentified" : "";
		},
		code: 0,
		location: 0,
		ctrlKey: 0,
		shiftKey: 0,
		altKey: 0,
		metaKey: 0,
		repeat: 0,
		locale: 0,
		getModifierState: nr,
		charCode: function(e) {
			return e.type === "keypress" ? Pn(e) : 0;
		},
		keyCode: function(e) {
			return e.type === "keydown" || e.type === "keyup" ? e.keyCode : 0;
		},
		which: function(e) {
			return e.type === "keypress" ? Pn(e) : e.type === "keydown" || e.type === "keyup" ? e.keyCode : 0;
		}
	})), ir = Ln(D({}, Gn, {
		pointerId: 0,
		width: 0,
		height: 0,
		pressure: 0,
		tangentialPressure: 0,
		tiltX: 0,
		tiltY: 0,
		twist: 0,
		pointerType: 0,
		isPrimary: 0
	})), ar = Ln(D({}, Rn, { submitter: 0 })), or = Ln(D({}, Bn, {
		touches: 0,
		targetTouches: 0,
		changedTouches: 0,
		altKey: 0,
		metaKey: 0,
		ctrlKey: 0,
		shiftKey: 0,
		getModifierState: nr
	})), sr = Ln(D({}, Rn, {
		propertyName: 0,
		elapsedTime: 0,
		pseudoElement: 0
	})), cr = Ln(D({}, Gn, {
		deltaX: function(e) {
			return "deltaX" in e ? e.deltaX : "wheelDeltaX" in e ? -e.wheelDeltaX : 0;
		},
		deltaY: function(e) {
			return "deltaY" in e ? e.deltaY : "wheelDeltaY" in e ? -e.wheelDeltaY : "wheelDelta" in e ? -e.wheelDelta : 0;
		},
		deltaZ: 0,
		deltaMode: 0
	})), lr = Ln(D({}, Rn, {
		newState: 0,
		oldState: 0,
		source: 0
	})), ur = [
		9,
		13,
		27,
		32
	], dr = Dn && "CompositionEvent" in window, fr = null;
	Dn && "documentMode" in document && (fr = document.documentMode);
	var pr = Dn && "TextEvent" in window && !fr, mr = Dn && (!dr || fr && 8 < fr && 11 >= fr), hr = " ", gr = !1;
	function _r(e, t) {
		switch (e) {
			case "keyup": return ur.indexOf(t.keyCode) !== -1;
			case "keydown": return t.keyCode !== 229;
			case "keypress":
			case "mousedown":
			case "focusout": return !0;
			default: return !1;
		}
	}
	function vr(e) {
		return e = e.detail, typeof e == "object" && "data" in e ? e.data : null;
	}
	var yr = !1;
	function br(e, t) {
		switch (e) {
			case "compositionend": return vr(t);
			case "keypress": return t.which === 32 ? (gr = !0, hr) : null;
			case "textInput": return e = t.data, e === hr && gr ? null : e;
			default: return null;
		}
	}
	function xr(e, t) {
		if (yr) return e === "compositionend" || !dr && _r(e, t) ? (e = Nn(), Mn = jn = An = null, yr = !1, e) : null;
		switch (e) {
			case "paste": return null;
			case "keypress":
				if (!(t.ctrlKey || t.altKey || t.metaKey) || t.ctrlKey && t.altKey) {
					if (t.char && 1 < t.char.length) return t.char;
					if (t.which) return String.fromCharCode(t.which);
				}
				return null;
			case "compositionend": return mr && t.locale !== "ko" ? null : t.data;
			default: return null;
		}
	}
	var Sr = {
		color: !0,
		date: !0,
		datetime: !0,
		"datetime-local": !0,
		email: !0,
		month: !0,
		number: !0,
		password: !0,
		range: !0,
		search: !0,
		tel: !0,
		text: !0,
		time: !0,
		url: !0,
		week: !0
	};
	function Cr(e) {
		var t = e && e.nodeName && e.nodeName.toLowerCase();
		return t === "input" ? !!Sr[e.type] : t === "textarea";
	}
	function wr(e, t, n, r) {
		xn ? Sn ? Sn.push(r) : Sn = [r] : xn = r, t = Jf(t, "onChange"), 0 < t.length && (n = new zn("onChange", "change", null, n, r), e.push({
			event: n,
			listeners: t
		}));
	}
	var Tr = null, Er = null;
	function Dr(e) {
		Vf(e, 0);
	}
	function Or(e) {
		if (en(Pt(e))) return e;
	}
	function kr(e, t) {
		if (e === "change") return t;
	}
	var Ar = !1;
	if (Dn) {
		var jr;
		if (Dn) {
			var Mr = "oninput" in document;
			if (!Mr) {
				var Nr = document.createElement("div");
				Nr.setAttribute("oninput", "return;"), Mr = typeof Nr.oninput == "function";
			}
			jr = Mr;
		} else jr = !1;
		Ar = jr && (!document.documentMode || 9 < document.documentMode);
	}
	function Pr() {
		Tr && (Tr.detachEvent("onpropertychange", Fr), Er = Tr = null);
	}
	function Fr(e) {
		if (e.propertyName === "value" && Or(Er)) {
			var t = [];
			wr(t, Er, e, bn(e)), Tn(Dr, t);
		}
	}
	function Ir(e, t, n) {
		e === "focusin" ? (Pr(), Tr = t, Er = n, Tr.attachEvent("onpropertychange", Fr)) : e === "focusout" && Pr();
	}
	function Lr(e) {
		if (e === "selectionchange" || e === "keyup" || e === "keydown") return Or(Er);
	}
	function Rr(e, t) {
		if (e === "click") return Or(t);
	}
	function zr(e, t) {
		if (e === "input" || e === "change") return Or(t);
	}
	function Br(e, t) {
		return e === t && (e !== 0 || 1 / e == 1 / t) || e !== e && t !== t;
	}
	var Vr = typeof Object.is == "function" ? Object.is : Br;
	function Hr(e, t) {
		if (Vr(e, t)) return !0;
		if (typeof e != "object" || !e || typeof t != "object" || !t) return !1;
		var n = Object.keys(e), r = Object.keys(t);
		if (n.length !== r.length) return !1;
		for (r = 0; r < n.length; r++) {
			var i = n[r];
			if (!R.call(t, i) || !Vr(e[i], t[i])) return !1;
		}
		return !0;
	}
	function Ur(e) {
		if (e ||= typeof document < "u" ? document : void 0, e === void 0) return null;
		try {
			return e.activeElement || e.body;
		} catch {
			return e.body;
		}
	}
	function Wr(e) {
		for (; e && e.firstChild;) e = e.firstChild;
		return e;
	}
	function Gr(e, t) {
		var n = Wr(e);
		e = 0;
		for (var r; n;) {
			if (n.nodeType === 3) {
				if (r = e + n.textContent.length, e <= t && r >= t) return {
					node: n,
					offset: t - e
				};
				e = r;
			}
			e: {
				for (; n;) {
					if (n.nextSibling) {
						n = n.nextSibling;
						break e;
					}
					n = n.parentNode;
				}
				n = void 0;
			}
			n = Wr(n);
		}
	}
	function Kr(e, t) {
		return e && t ? e === t ? !0 : e && e.nodeType === 3 ? !1 : t && t.nodeType === 3 ? Kr(e, t.parentNode) : "contains" in e ? e.contains(t) : e.compareDocumentPosition ? !!(e.compareDocumentPosition(t) & 16) : !1 : !1;
	}
	function qr(e) {
		e = e != null && e.ownerDocument != null && e.ownerDocument.defaultView != null ? e.ownerDocument.defaultView : window;
		for (var t = Ur(e.document); t instanceof e.HTMLIFrameElement;) {
			try {
				var n = typeof t.contentWindow.location.href == "string";
			} catch {
				n = !1;
			}
			if (n) e = t.contentWindow;
			else break;
			t = Ur(e.document);
		}
		return t;
	}
	function Jr(e) {
		var t = e && e.nodeName && e.nodeName.toLowerCase();
		return t && (t === "input" && (e.type === "text" || e.type === "search" || e.type === "tel" || e.type === "url" || e.type === "password") || t === "textarea" || e.contentEditable === "true");
	}
	var Yr = Dn && "documentMode" in document && 11 >= document.documentMode, Xr = null, Zr = null, Qr = null, $r = !1;
	function ei(e, t, n) {
		var r = n.window === n ? n.document : n.nodeType === 9 ? n : n.ownerDocument;
		$r || Xr == null || Xr !== Ur(r) || (r = Xr, "selectionStart" in r && Jr(r) ? r = {
			start: r.selectionStart,
			end: r.selectionEnd
		} : (r = (r.ownerDocument && r.ownerDocument.defaultView || window).getSelection(), r = {
			anchorNode: r.anchorNode,
			anchorOffset: r.anchorOffset,
			focusNode: r.focusNode,
			focusOffset: r.focusOffset
		}), Qr && Hr(Qr, r) || (Qr = r, r = Jf(Zr, "onSelect"), 0 < r.length && (t = new zn("onSelect", "select", null, t, n), e.push({
			event: t,
			listeners: r
		}), t.target = Xr)));
	}
	function ti(e, t) {
		var n = {};
		return n[e.toLowerCase()] = t.toLowerCase(), n["Webkit" + e] = "webkit" + t, n["Moz" + e] = "moz" + t, n;
	}
	var ni = {
		animationend: ti("Animation", "AnimationEnd"),
		animationiteration: ti("Animation", "AnimationIteration"),
		animationstart: ti("Animation", "AnimationStart"),
		transitionrun: ti("Transition", "TransitionRun"),
		transitionstart: ti("Transition", "TransitionStart"),
		transitioncancel: ti("Transition", "TransitionCancel"),
		transitionend: ti("Transition", "TransitionEnd")
	}, ri = {}, ii = {};
	Dn && (ii = document.createElement("div").style, "AnimationEvent" in window || (delete ni.animationend.animation, delete ni.animationiteration.animation, delete ni.animationstart.animation), "TransitionEvent" in window || delete ni.transitionend.transition);
	function ai(e) {
		if (ri[e]) return ri[e];
		if (!ni[e]) return e;
		var t = ni[e], n;
		for (n in t) if (t.hasOwnProperty(n) && n in ii) return ri[e] = t[n];
		return e;
	}
	var oi = ai("animationend"), si = ai("animationiteration"), ci = ai("animationstart"), li = ai("transitionrun"), ui = ai("transitionstart"), di = ai("transitioncancel"), fi = ai("transitionend"), pi = /* @__PURE__ */ new Map(), mi = "abort auxClick beforeToggle cancel canPlay canPlayThrough click close contextMenu copy cut drag dragEnd dragEnter dragExit dragLeave dragOver dragStart drop durationChange emptied encrypted ended error fullscreenChange fullscreenError gotPointerCapture input invalid keyDown keyPress keyUp load loadedData loadedMetadata loadStart lostPointerCapture mouseDown mouseMove mouseOut mouseOver mouseUp paste pause play playing pointerCancel pointerDown pointerMove pointerOut pointerOver pointerUp progress rateChange reset resize seeked seeking stalled submit suspend timeUpdate touchCancel touchEnd touchStart volumeChange scroll toggle touchMove waiting wheel".split(" ");
	mi.push("scrollEnd");
	function hi(e, t) {
		pi.set(e, t), Bt(t, [e]);
	}
	var gi = 0;
	function _i(e, t) {
		if (e.name != null && e.name !== "auto") return e.name;
		if (t.autoName !== null) return t.autoName;
		e = bd.identifierPrefix;
		var n = gi++;
		return e = "_" + e + "t_" + n.toString(32) + "_", t.autoName = e;
	}
	function vi(e) {
		if (e == null || typeof e == "string") return e;
		var t = null, n = Od;
		if (n !== null) for (var r = 0; r < n.length; r++) {
			var i = e[n[r]];
			if (i != null) {
				if (i === "none") return "none";
				t = t == null ? i : t + (" " + i);
			}
		}
		return t ?? e.default;
	}
	function yi(e, t) {
		return e = vi(e), t = vi(t), t == null ? e === "auto" ? null : e : t === "auto" ? null : t;
	}
	var bi = typeof reportError == "function" ? reportError : function(e) {
		if (typeof window == "object" && typeof window.ErrorEvent == "function") {
			var t = new window.ErrorEvent("error", {
				bubbles: !0,
				cancelable: !0,
				message: typeof e == "object" && e && typeof e.message == "string" ? String(e.message) : String(e),
				error: e
			});
			if (!window.dispatchEvent(t)) return;
		} else if (typeof process == "object" && typeof process.emit == "function") {
			process.emit("uncaughtException", e);
			return;
		}
		console.error(e);
	}, xi = [], Si = 0, Ci = 0;
	function wi() {
		for (var e = Si, t = Ci = Si = 0; t < e;) {
			var n = xi[t];
			xi[t++] = null;
			var r = xi[t];
			xi[t++] = null;
			var i = xi[t];
			xi[t++] = null;
			var a = xi[t];
			if (xi[t++] = null, r !== null && i !== null) {
				var o = r.pending;
				o === null ? i.next = i : (i.next = o.next, o.next = i), r.pending = i;
			}
			a !== 0 && Oi(n, i, a);
		}
	}
	function Ti(e, t, n, r) {
		xi[Si++] = e, xi[Si++] = t, xi[Si++] = n, xi[Si++] = r, Ci |= r, e.lanes |= r, e = e.alternate, e !== null && (e.lanes |= r);
	}
	function Ei(e, t, n, r) {
		return Ti(e, t, n, r), ki(e);
	}
	function Di(e, t) {
		return Ti(e, null, null, t), ki(e);
	}
	function Oi(e, t, n) {
		e.lanes |= n;
		var r = e.alternate;
		r !== null && (r.lanes |= n);
		for (var i = !1, a = e.return; a !== null;) a.childLanes |= n, r = a.alternate, r !== null && (r.childLanes |= n), a.tag === 22 && (e = a.stateNode, e === null || e._visibility & 1 || (i = !0)), e = a, a = a.return;
		return e.tag === 3 ? (a = e.stateNode, i && t !== null && (i = 31 - Qe(n), e = a.hiddenUpdates, r = e[i], r === null ? e[i] = [t] : r.push(t), t.lane = n | 536870912), a) : null;
	}
	function ki(e) {
		if (50 < kd) throw kd = 0, Ad = null, Error(i(185));
		for (var t = e.return; t !== null;) e = t, t = e.return;
		return e.tag === 3 ? e.stateNode : null;
	}
	var Ai = {};
	function ji(e, t, n, r) {
		this.tag = e, this.key = n, this.sibling = this.child = this.return = this.stateNode = this.type = this.elementType = null, this.index = 0, this.refCleanup = this.ref = null, this.pendingProps = t, this.dependencies = this.memoizedState = this.updateQueue = this.memoizedProps = null, this.mode = r, this.subtreeFlags = this.flags = 0, this.deletions = null, this.childLanes = this.lanes = 0, this.alternate = null;
	}
	function Mi(e, t, n, r) {
		return new ji(e, t, n, r);
	}
	function Ni(e) {
		return e = e.prototype, !(!e || !e.isReactComponent);
	}
	function Pi(e, t) {
		var n = e.alternate;
		return n === null ? (n = Mi(e.tag, t, e.key, e.mode), n.elementType = e.elementType, n.type = e.type, n.stateNode = e.stateNode, n.alternate = e, e.alternate = n) : (n.pendingProps = t, n.type = e.type, n.flags = 0, n.subtreeFlags = 0, n.deletions = null), n.flags = e.flags & 0x47f00000, n.childLanes = e.childLanes, n.lanes = e.lanes, n.child = e.child, n.memoizedProps = e.memoizedProps, n.memoizedState = e.memoizedState, n.updateQueue = e.updateQueue, t = e.dependencies, n.dependencies = t === null ? null : {
			lanes: t.lanes,
			firstContext: t.firstContext
		}, n.sibling = e.sibling, n.index = e.index, n.ref = e.ref, n.refCleanup = e.refCleanup, n;
	}
	function Fi(e, t) {
		e.flags &= 0x47f00002;
		var n = e.alternate;
		return n === null ? (e.childLanes = 0, e.lanes = t, e.child = null, e.subtreeFlags = 0, e.memoizedProps = null, e.memoizedState = null, e.updateQueue = null, e.dependencies = null, e.stateNode = null) : (e.childLanes = n.childLanes, e.lanes = n.lanes, e.child = n.child, e.subtreeFlags = 0, e.deletions = null, e.memoizedProps = n.memoizedProps, e.memoizedState = n.memoizedState, e.updateQueue = n.updateQueue, e.type = n.type, t = n.dependencies, e.dependencies = t === null ? null : {
			lanes: t.lanes,
			firstContext: t.firstContext
		}), e;
	}
	function Ii(e, t, n, r, a, o) {
		var s = 0;
		if (r = e, typeof r == "function") Ni(r) && (s = 1);
		else if (typeof r == "string") s = qm(e, n, xe.current) ? 26 : e === "html" || e === "head" || e === "body" ? 27 : 5;
		else e: switch (r) {
			case se: return e = Mi(31, n, t, a), e.elementType = se, e.lanes = o, e;
			case ee: return Li(n.children, a, o, t);
			case te:
				s = 8, a |= 24;
				break;
			case j: return e = Mi(12, n, t, a | 2), e.elementType = j, e.lanes = o, e;
			case re: return e = Mi(13, n, t, a), e.elementType = re, e.lanes = o, e;
			case ie: return e = Mi(19, n, t, a), e.elementType = ie, e.lanes = o, e;
			case ce:
			case ue: return e = a | 32, e = Mi(30, n, t, e), e.elementType = ue, e.lanes = o, e.stateNode = {
				autoName: null,
				paired: null,
				clones: null,
				ref: null
			}, e;
			default:
				if (typeof r == "object" && r) switch (r.$$typeof) {
					case N:
						s = 10;
						break e;
					case M:
						s = 9;
						break e;
					case ne:
						s = 11;
						break e;
					case ae:
						s = 14;
						break e;
					case oe:
						s = 16, r = null;
						break e;
				}
				s = 29, n = Error(i(130, e === null ? "null" : typeof e, "")), r = null;
		}
		return t = Mi(s, n, t, a), t.elementType = e, t.type = r, t.lanes = o, t;
	}
	function Li(e, t, n, r) {
		return e = Mi(7, e, r, t), e.lanes = n, e;
	}
	function Ri(e, t, n) {
		return e = Mi(6, e, null, t), e.lanes = n, e;
	}
	function zi(e) {
		var t = Mi(18, null, null, 0);
		return t.stateNode = e, t;
	}
	function Bi(e, t, n) {
		return t = Mi(4, e.children === null ? [] : e.children, e.key, t), t.lanes = n, t.stateNode = {
			containerInfo: e.containerInfo,
			pendingChildren: null,
			implementation: e.implementation
		}, t;
	}
	var Vi = /* @__PURE__ */ new WeakMap();
	function Hi(e, t) {
		if (typeof e == "object" && e) {
			var n = Vi.get(e);
			return n === void 0 ? (t = {
				value: e,
				source: t,
				stack: Fe(t)
			}, Vi.set(e, t), t) : n;
		}
		return {
			value: e,
			source: t,
			stack: Fe(t)
		};
	}
	var Ui = [], Wi = 0, Gi = null, Ki = 0, qi = [], Ji = 0, Yi = null, Xi = 1, Zi = "";
	function Qi(e, t) {
		Ui[Wi++] = Ki, Ui[Wi++] = Gi, Gi = e, Ki = t;
	}
	function $i(e, t, n) {
		qi[Ji++] = Xi, qi[Ji++] = Zi, qi[Ji++] = Yi, Yi = e;
		var r = Xi;
		e = Zi;
		var i = 32 - Qe(r) - 1;
		r &= ~(1 << i), n += 1;
		var a = 32 - Qe(t) + i;
		if (30 < a) {
			var o = i - i % 5;
			a = (r & (1 << o) - 1).toString(32), r >>= o, i -= o, Xi = 1 << 32 - Qe(t) + i | n << i | r, Zi = a + e;
		} else Xi = 1 << a | n << i | r, Zi = e;
	}
	function ea(e) {
		e.return !== null && (Qi(e, 1), $i(e, 1, 0));
	}
	function ta(e) {
		for (; e === Gi;) Gi = Ui[--Wi], Ui[Wi] = null, Ki = Ui[--Wi], Ui[Wi] = null;
		for (; e === Yi;) Yi = qi[--Ji], qi[Ji] = null, Zi = qi[--Ji], qi[Ji] = null, Xi = qi[--Ji], qi[Ji] = null;
	}
	function na(e, t) {
		qi[Ji++] = Xi, qi[Ji++] = Zi, qi[Ji++] = Yi, Xi = t.id, Zi = t.overflow, Yi = e;
	}
	var ra = null, B = null, V = !1, ia = null, aa = !1, oa = Error(i(519));
	function sa(e) {
		throw pa(Hi(Error(i(418, 1 < arguments.length && arguments[1] !== void 0 && arguments[1] ? "text" : "HTML", "")), e)), oa;
	}
	function ca(e) {
		var t = e.stateNode, n = e.type, r = e.memoizedProps;
		switch (t[St] = e, t[Ct] = r, n) {
			case "dialog":
				Q("cancel", t), Q("close", t);
				break;
			case "iframe":
			case "object":
			case "embed":
				Q("load", t);
				break;
			case "video":
			case "audio":
				for (n = 0; n < zf.length; n++) Q(zf[n], t);
				break;
			case "source":
				Q("error", t);
				break;
			case "img":
			case "image":
			case "link":
				Q("error", t), Q("load", t);
				break;
			case "details":
				Q("toggle", t);
				break;
			case "input":
				Q("invalid", t), an(t, r.value, r.defaultValue, r.checked, r.defaultChecked, r.type, r.name, !0);
				break;
			case "select":
				Q("invalid", t);
				break;
			case "textarea": Q("invalid", t), ln(t, r.value, r.defaultValue, r.children);
		}
		n = r.children, typeof n != "string" && typeof n != "number" && typeof n != "bigint" || t.textContent === "" + n || !0 === r.suppressHydrationWarning || ep(t.textContent, n) ? (r.popover != null && (Q("beforetoggle", t), Q("toggle", t)), r.onScroll != null && Q("scroll", t), r.onScrollEnd != null && Q("scrollend", t), r.onClick != null && (t.onclick = vn), t = !0) : t = !1, t || sa(e, !0);
	}
	function la(e) {
		for (ra = e.return; ra;) switch (ra.tag) {
			case 5:
			case 31:
			case 13:
				aa = !1;
				return;
			case 27:
			case 3:
				aa = !0;
				return;
			default: ra = ra.return;
		}
	}
	function ua(e) {
		if (e !== ra) return !1;
		if (!V) return la(e), V = !0, !1;
		var t = e.tag, n;
		if ((n = t !== 3 && t !== 27) && ((n = t === 5) && (n = e.type, n = n === "form" || n === "button" || pp(e.type, e.memoizedProps)), n = !n), n && B && sa(e), la(e), t === 13) {
			if (e = e.memoizedState, e = e === null ? null : e.dehydrated, !e) throw Error(i(317));
			B = dm(e);
		} else if (t === 31) {
			if (e = e.memoizedState, e = e === null ? null : e.dehydrated, !e) throw Error(i(317));
			B = dm(e);
		} else t === 27 ? (t = B, Sp(e.type) ? (e = um, um = null, B = e) : B = t) : B = ra ? lm(e.stateNode.nextSibling) : null;
		return !0;
	}
	function da() {
		B = ra = null, V = !1;
	}
	function fa() {
		var e = ia;
		return e !== null && (fd === null ? fd = e : fd.push.apply(fd, e), ia = null), e;
	}
	function pa(e) {
		ia === null ? ia = [e] : ia.push(e);
	}
	var ma = ye(null), ha = null, ga = null;
	function _a(e, t, n) {
		L(ma, t._currentValue), t._currentValue = n;
	}
	function va(e) {
		e._currentValue = ma.current, be(ma);
	}
	function ya(e, t, n) {
		for (; e !== null;) {
			var r = e.alternate;
			if ((e.childLanes & t) === t ? r !== null && (r.childLanes & t) !== t && (r.childLanes |= t) : (e.childLanes |= t, r !== null && (r.childLanes |= t)), e === n) break;
			e = e.return;
		}
	}
	function ba(e, t, n, r) {
		var a = e.child;
		for (a !== null && (a.return = e); a !== null;) {
			var o = a.dependencies;
			if (o !== null) {
				var s = a.child;
				o = o.firstContext;
				e: for (; o !== null;) {
					var c = o;
					o = a;
					for (var l = 0; l < t.length; l++) if (c.context === t[l]) {
						o.lanes |= n, c = o.alternate, c !== null && (c.lanes |= n), ya(o.return, n, e), r || (s = null);
						break e;
					}
					o = c.next;
				}
			} else if (a.tag === 18) {
				if (s = a.return, s === null) throw Error(i(341));
				s.lanes |= n, o = s.alternate, o !== null && (o.lanes |= n), ya(s, n, e), s = null;
			} else a.tag === 13 && a.memoizedState !== null && a.memoizedState.dehydrated === null ? (a.lanes |= n, s = a.alternate, s !== null && (s.lanes |= n), ya(a.return, n, e), s = a.child, s = s === null ? null : s.sibling) : s = a.child;
			if (s !== null) s.return = a;
			else for (s = a; s !== null;) {
				if (s === e) {
					s = null;
					break;
				}
				if (a = s.sibling, a !== null) {
					a.return = s.return, s = a;
					break;
				}
				s = s.return;
			}
			a = s;
		}
	}
	function xa(e, t, n, r) {
		e = null;
		for (var a = t, o = !1; a !== null;) {
			if (!o) {
				if (a.flags & 524288) o = !0;
				else if (a.flags & 262144) break;
			}
			if (a.tag === 10) {
				var s = a.alternate;
				if (s === null) throw Error(i(387));
				if (s = s.memoizedProps, s !== null) {
					var c = a.type;
					Vr(a.pendingProps.value, s.value) || (e === null ? e = [c] : e.push(c));
				}
			} else if (a === we.current) {
				if (s = a.alternate, s === null) throw Error(i(387));
				s.memoizedState.memoizedState !== a.memoizedState.memoizedState && (e === null ? e = [sh] : e.push(sh));
			}
			a = a.return;
		}
		return e !== null && ba(t, e, n, r), t.flags |= 262144, e !== null;
	}
	function Sa(e) {
		for (e = e.firstContext; e !== null;) {
			if (!Vr(e.context._currentValue, e.memoizedValue)) return !0;
			e = e.next;
		}
		return !1;
	}
	function Ca(e) {
		ha = e, ga = null, e = e.dependencies, e !== null && (e.firstContext = null);
	}
	function wa(e) {
		return Ea(ha, e);
	}
	function Ta(e, t) {
		return ha === null && Ca(e), Ea(e, t);
	}
	function Ea(e, t) {
		var n = t._currentValue;
		if (t = {
			context: t,
			memoizedValue: n,
			next: null
		}, ga === null) {
			if (e === null) throw Error(i(308));
			ga = t, e.dependencies = {
				lanes: 0,
				firstContext: t
			}, e.flags |= 524288;
		} else ga = ga.next = t;
		return n;
	}
	var Da = typeof AbortController < "u" ? AbortController : function() {
		var e = [], t = this.signal = {
			aborted: !1,
			addEventListener: function(t, n) {
				e.push(n);
			}
		};
		this.abort = function() {
			t.aborted = !0, e.forEach(function(e) {
				return e();
			});
		};
	}, Oa = t.unstable_scheduleCallback, ka = t.unstable_NormalPriority, Aa = {
		$$typeof: N,
		Consumer: null,
		Provider: null,
		_currentValue: null,
		_currentValue2: null,
		_threadCount: 0
	};
	function ja() {
		return {
			controller: new Da(),
			data: /* @__PURE__ */ new Map(),
			refCount: 0
		};
	}
	function Ma(e) {
		e.refCount--, e.refCount === 0 && Oa(ka, function() {
			e.controller.abort();
		});
	}
	function Na(e, t) {
		if (e.pendingLanes & 4194048) {
			var n = e.transitionTypes;
			for (n === null && (n = e.transitionTypes = []), e = 0; e < t.length; e++) {
				var r = t[e];
				n.indexOf(r) === -1 && n.push(r);
			}
		}
	}
	var Pa = null;
	function Fa(e) {
		var t = e.transitionTypes;
		return e.transitionTypes = null, t;
	}
	var Ia = null, La = 0, Ra = 0, za = null;
	function Ba(e, t) {
		if (Ia === null) {
			var n = Ia = [];
			La = 0, Ra = Pf(), za = {
				status: "pending",
				value: void 0,
				then: function(e) {
					n.push(e);
				}
			};
		}
		return La++, t.then(Va, Va), t;
	}
	function Va() {
		if (--La === 0 && (Pa = null, Ia !== null)) {
			za !== null && (za.status = "fulfilled");
			var e = Ia;
			Ia = null, Ra = 0, za = null;
			for (var t = 0; t < e.length; t++) (0, e[t])();
		}
	}
	function Ha(e, t) {
		var n = [], r = {
			status: "pending",
			value: null,
			reason: null,
			then: function(e) {
				n.push(e);
			}
		};
		return e.then(function() {
			r.status = "fulfilled", r.value = t;
			for (var e = 0; e < n.length; e++) (0, n[e])(t);
		}, function(e) {
			for (r.status = "rejected", r.reason = e, e = 0; e < n.length; e++) (0, n[e])(void 0);
		}), r;
	}
	var Ua = F.S;
	F.S = function(e, t) {
		if (hd = Be(), typeof t == "object" && t && typeof t.then == "function" && Ba(e, t), Pa !== null) for (var n = bf; n !== null;) Na(n, Pa), n = n.next;
		if (n = e.types, n !== null) {
			for (var r = bf; r !== null;) Na(r, n), r = r.next;
			if (Ra !== 0) {
				r = Pa, r === null && (r = Pa = []);
				for (var i = 0; i < n.length; i++) {
					var a = n[i];
					r.indexOf(a) === -1 && r.push(a);
				}
			}
		}
		Ua !== null && Ua(e, t);
	};
	var Wa = ye(null);
	function Ga() {
		var e = Wa.current;
		return e === null ? q.pooledCache : e;
	}
	function Ka(e, t) {
		t === null ? L(Wa, Wa.current) : L(Wa, t.pool);
	}
	function qa() {
		var e = Ga();
		return e === null ? null : {
			parent: Aa._currentValue,
			pool: e
		};
	}
	var Ja = Error(i(460)), Ya = Error(i(474)), Xa = Error(i(542)), Za = { then: function() {} };
	function Qa(e) {
		return e = e.status, e === "fulfilled" || e === "rejected";
	}
	function $a(e, t, n) {
		switch (n = e[n], n === void 0 ? e.push(t) : n !== t && (t.then(vn, vn), t = n), t.status) {
			case "fulfilled": return t.value;
			case "rejected": throw e = t.reason, ro(e), e === void 0 && !("reason" in t) ? Error(i(600)) : e;
			default:
				if (typeof t.status == "string") t.then(vn, vn);
				else {
					if (e = q, e !== null && 100 < e.shellSuspendCounter) throw Error(i(482));
					e = t, e.status = "pending", e.then(function(e) {
						if (t.status === "pending") {
							var n = t;
							n.status = "fulfilled", n.value = e;
						}
					}, function(e) {
						if (t.status === "pending") {
							var n = t;
							n.status = "rejected", n.reason = e;
						}
					});
				}
				switch (t.status) {
					case "fulfilled": return t.value;
					case "rejected": throw e = t.reason, ro(e), e;
				}
				throw to = t, Ja;
		}
	}
	function eo(e) {
		try {
			return (0, e._init)(e._payload);
		} catch (e) {
			throw typeof e == "object" && e && typeof e.then == "function" ? (to = e, Ja) : e;
		}
	}
	var to = null;
	function no() {
		if (to === null) throw Error(i(459));
		var e = to;
		return to = null, e;
	}
	function ro(e) {
		if (e === Ja || e === Xa) throw Error(i(483));
	}
	var io = null, ao = 0;
	function oo(e) {
		var t = ao;
		return ao += 1, io === null && (io = []), $a(io, e, t);
	}
	function so(e, t) {
		t = t.props.ref, e.ref = t === void 0 ? null : t;
	}
	function co(e, t) {
		throw t.$$typeof === O ? Error(i(525)) : (e = Object.prototype.toString.call(t), Error(i(31, e === "[object Object]" ? "object with keys {" + Object.keys(t).join(", ") + "}" : e)));
	}
	function lo(e) {
		function t(t, n) {
			if (e) {
				var r = t.deletions;
				r === null ? (t.deletions = [n], t.flags |= 16) : r.push(n);
			}
		}
		function n(n, r) {
			if (!e) return null;
			for (; r !== null;) t(n, r), r = r.sibling;
			return null;
		}
		function r(e) {
			for (var t = /* @__PURE__ */ new Map(); e !== null;) e.key === null ? t.set(e.index, e) : t.set(e.key, e), e = e.sibling;
			return t;
		}
		function a(e, t) {
			return e = Pi(e, t), e.index = 0, e.sibling = null, e;
		}
		function o(t, n, r) {
			return t.index = r, e ? (r = t.alternate, r === null ? (t.flags |= 0x8000002, n) : (r = r.index, r < n ? (t.flags |= 2, n) : r)) : (t.flags |= 1048576, n);
		}
		function s(t) {
			return e && t.alternate === null && (t.flags |= 0x8000002), t;
		}
		function c(e, t, n, r) {
			return t === null || t.tag !== 6 ? (t = Ri(n, e.mode, r), t.return = e, t) : (t = a(t, n), t.return = e, t);
		}
		function l(e, t, n, r) {
			var i = n.type;
			return i === ee ? (e = d(e, t, n.props.children, r, n.key), so(e, n), e) : t !== null && (t.elementType === i || typeof i == "object" && i && i.$$typeof === oe && eo(i) === t.type) ? (t = a(t, n.props), so(t, n), t.return = e, t) : (t = Ii(n.type, n.key, n.props, null, e.mode, r), so(t, n), t.return = e, t);
		}
		function u(e, t, n, r) {
			return t === null || t.tag !== 4 || t.stateNode.containerInfo !== n.containerInfo || t.stateNode.implementation !== n.implementation ? (t = Bi(n, e.mode, r), t.return = e, t) : (t = a(t, n.children || []), t.return = e, t);
		}
		function d(e, t, n, r, i) {
			return t === null || t.tag !== 7 ? (t = Li(n, e.mode, r, i), t.return = e, t) : (t = a(t, n), t.return = e, t);
		}
		function f(e, t, n) {
			if (typeof t == "string" && t !== "" || typeof t == "number" || typeof t == "bigint") return t = Ri("" + t, e.mode, n), t.return = e, t;
			if (typeof t == "object" && t) {
				switch (t.$$typeof) {
					case k: return n = Ii(t.type, t.key, t.props, null, e.mode, n), so(n, t), n.return = e, n;
					case A: return t = Bi(t, e.mode, n), t.return = e, t;
					case oe: return t = eo(t), f(e, t, n);
				}
				if (P(t) || pe(t)) return t = Li(t, e.mode, n, null), t.return = e, t;
				if (typeof t.then == "function") return f(e, oo(t), n);
				if (t.$$typeof === N) return f(e, Ta(e, t), n);
				co(e, t);
			}
			return null;
		}
		function p(e, t, n, r) {
			var i = t === null ? null : t.key;
			if (typeof n == "string" && n !== "" || typeof n == "number" || typeof n == "bigint") return i === null ? c(e, t, "" + n, r) : null;
			if (typeof n == "object" && n) {
				switch (n.$$typeof) {
					case k: return n.key === i ? l(e, t, n, r) : null;
					case A: return n.key === i ? u(e, t, n, r) : null;
					case oe: return n = eo(n), p(e, t, n, r);
				}
				if (P(n) || pe(n)) return i === null ? d(e, t, n, r, null) : null;
				if (typeof n.then == "function") return p(e, t, oo(n), r);
				if (n.$$typeof === N) return p(e, t, Ta(e, n), r);
				co(e, n);
			}
			return null;
		}
		function m(e, t, n, r, i) {
			if (typeof r == "string" && r !== "" || typeof r == "number" || typeof r == "bigint") return e = e.get(n) || null, c(t, e, "" + r, i);
			if (typeof r == "object" && r) {
				switch (r.$$typeof) {
					case k: return e = e.get(r.key === null ? n : r.key) || null, l(t, e, r, i);
					case A: return e = e.get(r.key === null ? n : r.key) || null, u(t, e, r, i);
					case oe: return r = eo(r), m(e, t, n, r, i);
				}
				if (P(r) || pe(r)) return e = e.get(n) || null, d(t, e, r, i, null);
				if (typeof r.then == "function") return m(e, t, n, oo(r), i);
				if (r.$$typeof === N) return m(e, t, n, Ta(t, r), i);
				co(t, r);
			}
			return null;
		}
		function h(i, a, s, c) {
			for (var l = null, u = null, d = a, h = a = 0, g = null; d !== null && h < s.length; h++) {
				d.index > h ? (g = d, d = null) : g = d.sibling;
				var _ = p(i, d, s[h], c);
				if (_ === null) {
					d === null && (d = g);
					break;
				}
				e && d && _.alternate === null && t(i, d), a = o(_, a, h), u === null ? l = _ : u.sibling = _, u = _, d = g;
			}
			if (h === s.length) return n(i, d), V && Qi(i, h), l;
			if (d === null) {
				for (; h < s.length; h++) d = f(i, s[h], c), d !== null && (a = o(d, a, h), u === null ? l = d : u.sibling = d, u = d);
				return V && Qi(i, h), l;
			}
			for (d = r(d); h < s.length; h++) g = m(d, i, h, s[h], c), g !== null && (e && (_ = g.alternate, _ !== null && d.delete(_.key === null ? h : _.key)), a = o(g, a, h), u === null ? l = g : u.sibling = g, u = g);
			return e && d.forEach(function(e) {
				return t(i, e);
			}), V && Qi(i, h), l;
		}
		function g(a, s, c, l) {
			if (c == null) throw Error(i(151));
			for (var u = null, d = null, h = s, g = s = 0, _ = null, v = c.next(); h !== null && !v.done; g++, v = c.next()) {
				h.index > g ? (_ = h, h = null) : _ = h.sibling;
				var y = p(a, h, v.value, l);
				if (y === null) {
					h === null && (h = _);
					break;
				}
				e && h && y.alternate === null && t(a, h), s = o(y, s, g), d === null ? u = y : d.sibling = y, d = y, h = _;
			}
			if (v.done) return n(a, h), V && Qi(a, g), u;
			if (h === null) {
				for (; !v.done; g++, v = c.next()) v = f(a, v.value, l), v !== null && (s = o(v, s, g), d === null ? u = v : d.sibling = v, d = v);
				return V && Qi(a, g), u;
			}
			for (h = r(h); !v.done; g++, v = c.next()) v = m(h, a, g, v.value, l), v !== null && (e && (_ = v.alternate, _ !== null && h.delete(_.key === null ? g : _.key)), s = o(v, s, g), d === null ? u = v : d.sibling = v, d = v);
			return e && h.forEach(function(e) {
				return t(a, e);
			}), V && Qi(a, g), u;
		}
		function _(e, r, o, c) {
			if (typeof o == "object" && o && o.type === ee && o.key === null && o.props.ref === void 0 && (o = o.props.children), typeof o == "object" && o) {
				switch (o.$$typeof) {
					case k:
						e: {
							for (var l = o.key; r !== null;) {
								if (r.key === l) {
									if (l = o.type, l === ee) {
										if (r.tag === 7) {
											n(e, r.sibling), c = a(r, o.props.children), so(c, o), c.return = e, e = c;
											break e;
										}
									} else if (r.elementType === l || typeof l == "object" && l && l.$$typeof === oe && eo(l) === r.type) {
										n(e, r.sibling), c = a(r, o.props), so(c, o), c.return = e, e = c;
										break e;
									}
									n(e, r);
									break;
								}
								t(e, r), r = r.sibling;
							}
							o.type === ee ? (c = Li(o.props.children, e.mode, c, o.key), so(c, o), c.return = e, e = c) : (c = Ii(o.type, o.key, o.props, null, e.mode, c), so(c, o), c.return = e, e = c);
						}
						return s(e);
					case A:
						e: {
							for (l = o.key; r !== null;) {
								if (r.key === l) {
									if (r.tag === 4 && r.stateNode.containerInfo === o.containerInfo && r.stateNode.implementation === o.implementation) {
										n(e, r.sibling), c = a(r, o.children || []), c.return = e, e = c;
										break e;
									}
									n(e, r);
									break;
								}
								t(e, r), r = r.sibling;
							}
							c = Bi(o, e.mode, c), c.return = e, e = c;
						}
						return s(e);
					case oe: return o = eo(o), _(e, r, o, c);
				}
				if (P(o)) return h(e, r, o, c);
				if (pe(o)) {
					if (l = pe(o), typeof l != "function") throw Error(i(150));
					return o = l.call(o), g(e, r, o, c);
				}
				if (typeof o.then == "function") return _(e, r, oo(o), c);
				if (o.$$typeof === N) return _(e, r, Ta(e, o), c);
				co(e, o);
			}
			return typeof o == "string" && o !== "" || typeof o == "number" || typeof o == "bigint" ? (o = "" + o, r !== null && r.tag === 6 ? (n(e, r.sibling), c = a(r, o), c.return = e, e = c) : (n(e, r), c = Ri(o, e.mode, c), c.return = e, e = c), s(e)) : n(e, r);
		}
		return function(e, t, n, r) {
			try {
				ao = 0;
				var i = _(e, t, n, r);
				return io = null, i;
			} catch (t) {
				if (t === Ja || t === Xa) throw t;
				var a = Mi(29, t, null, e.mode);
				return a.lanes = r, a.return = e, a;
			}
		};
	}
	var uo = lo(!0), fo = lo(!1), po = !1;
	function mo(e) {
		e.updateQueue = {
			baseState: e.memoizedState,
			firstBaseUpdate: null,
			lastBaseUpdate: null,
			shared: {
				pending: null,
				lanes: 0,
				hiddenCallbacks: null
			},
			callbacks: null
		};
	}
	function ho(e, t) {
		e = e.updateQueue, t.updateQueue === e && (t.updateQueue = {
			baseState: e.baseState,
			firstBaseUpdate: e.firstBaseUpdate,
			lastBaseUpdate: e.lastBaseUpdate,
			shared: e.shared,
			callbacks: null
		});
	}
	function go(e) {
		return {
			lane: e,
			tag: 0,
			payload: null,
			callback: null,
			next: null
		};
	}
	function _o(e, t, n) {
		var r = e.updateQueue;
		if (r === null) return null;
		if (r = r.shared, K & 2) {
			var i = r.pending;
			return i === null ? t.next = t : (t.next = i.next, i.next = t), r.pending = t, t = ki(e), Oi(e, null, n), t;
		}
		return Ti(e, r, t, n), ki(e);
	}
	function vo(e, t, n) {
		if (t = t.updateQueue, t !== null && (t = t.shared, n & 4194048)) {
			var r = t.lanes;
			r &= e.pendingLanes, n |= r, t.lanes = n, ht(e, n);
		}
	}
	function yo(e, t) {
		var n = e.updateQueue, r = e.alternate;
		if (r !== null && (r = r.updateQueue, n === r)) {
			var i = null, a = null;
			if (n = n.firstBaseUpdate, n !== null) {
				do {
					var o = {
						lane: n.lane,
						tag: n.tag,
						payload: n.payload,
						callback: null,
						next: null
					};
					a === null ? i = a = o : a = a.next = o, n = n.next;
				} while (n !== null);
				a === null ? i = a = t : a = a.next = t;
			} else i = a = t;
			n = {
				baseState: r.baseState,
				firstBaseUpdate: i,
				lastBaseUpdate: a,
				shared: r.shared,
				callbacks: r.callbacks
			}, e.updateQueue = n;
		} else e = n.lastBaseUpdate, e === null ? n.firstBaseUpdate = t : e.next = t, n.lastBaseUpdate = t;
	}
	var bo = !1;
	function xo() {
		if (bo) {
			var e = za;
			if (e !== null) throw e;
		}
	}
	function So(e, t, n, r) {
		bo = !1;
		var i = e.updateQueue;
		po = !1;
		var a = i.firstBaseUpdate, o = i.lastBaseUpdate, s = i.shared.pending;
		if (s !== null) {
			i.shared.pending = null;
			var c = s, l = c.next;
			c.next = null, o === null ? a = l : o.next = l, o = c;
			var u = e.alternate;
			u !== null && (u = u.updateQueue, s = u.lastBaseUpdate, s !== o && (s === null ? u.firstBaseUpdate = l : s.next = l, u.lastBaseUpdate = c));
		}
		if (a !== null) {
			var d = i.baseState;
			o = 0, u = l = c = null, s = a;
			do {
				var f = s.lane & -536870913, p = f !== s.lane;
				if (p ? (Y & f) === f : (r & f) === f) {
					f !== 0 && f === Ra && (bo = !0), u !== null && (u = u.next = {
						lane: 0,
						tag: s.tag,
						payload: s.payload,
						callback: null,
						next: null
					});
					e: {
						var m = e, h = s;
						f = t;
						var g = n;
						switch (h.tag) {
							case 1:
								if (m = h.payload, typeof m == "function") {
									d = m.call(g, d, f);
									break e;
								}
								d = m;
								break e;
							case 3: m.flags = m.flags & -65537 | 128;
							case 0:
								if (m = h.payload, f = typeof m == "function" ? m.call(g, d, f) : m, f == null) break e;
								d = D({}, d, f);
								break e;
							case 2: po = !0;
						}
					}
					f = s.callback, f !== null && (e.flags |= 64, p && (e.flags |= 8192), p = i.callbacks, p === null ? i.callbacks = [f] : p.push(f));
				} else p = {
					lane: f,
					tag: s.tag,
					payload: s.payload,
					callback: s.callback,
					next: null
				}, u === null ? (l = u = p, c = d) : u = u.next = p, o |= f;
				if (s = s.next, s === null) {
					if (s = i.shared.pending, s === null) break;
					p = s, s = p.next, p.next = null, i.lastBaseUpdate = p, i.shared.pending = null;
				}
			} while (1);
			u === null && (c = d), i.baseState = c, i.firstBaseUpdate = l, i.lastBaseUpdate = u, a === null && (i.shared.lanes = 0), od |= o, e.lanes = o, e.memoizedState = d;
		}
	}
	function Co(e, t) {
		if (typeof e != "function") throw Error(i(191, e));
		e.call(t);
	}
	function wo(e, t) {
		var n = e.callbacks;
		if (n !== null) for (e.callbacks = null, e = 0; e < n.length; e++) Co(n[e], t);
	}
	var To = ye(null), Eo = ye(0);
	function Do(e, t) {
		e = id, L(Eo, e), L(To, t), id = e | t.baseLanes;
	}
	function Oo() {
		L(Eo, id), L(To, To.current);
	}
	function ko() {
		id = Eo.current, be(To), be(Eo);
	}
	var Ao = ye(null), jo = null;
	function Mo(e) {
		var t = e.alternate;
		L(Lo, Lo.current & 1), L(Ao, e), jo === null && (t === null || To.current !== null || t.memoizedState !== null) && (jo = e);
	}
	function No(e) {
		L(Lo, Lo.current), L(Ao, e), jo === null && (jo = e);
	}
	function Po(e) {
		e.tag === 22 ? (L(Lo, Lo.current), L(Ao, e), jo === null && (jo = e)) : Fo();
	}
	function Fo() {
		L(Lo, Lo.current), L(Ao, Ao.current);
	}
	function Io(e) {
		be(Ao), jo === e && (jo = null), be(Lo);
	}
	var Lo = ye(0);
	function Ro(e, t) {
		L(Ao, Ao.current), L(Lo, t);
	}
	function zo(e) {
		be(Lo), be(Ao), jo === e && (jo = null);
	}
	function Bo(e) {
		for (var t = e; t !== null;) {
			if (t.tag === 13) {
				var n = t.memoizedState;
				if (n !== null && (n = n.dehydrated, n === null || om(n) || sm(n))) return t;
			} else if (t.tag === 19 && t.memoizedProps.revealOrder !== "independent") {
				if (t.flags & 128) return t;
			} else if (t.child !== null) {
				t.child.return = t, t = t.child;
				continue;
			}
			if (t === e) break;
			for (; t.sibling === null;) {
				if (t.return === null || t.return === e) return null;
				t = t.return;
			}
			t.sibling.return = t.return, t = t.sibling;
		}
		return null;
	}
	var Vo = 0, H = null, U = null, Ho = null, Uo = !1, Wo = !1, Go = !1, Ko = 0, qo = 0, Jo = null, Yo = 0;
	function Xo() {
		throw Error(i(321));
	}
	function Zo(e, t) {
		if (t === null) return !1;
		for (var n = 0; n < t.length && n < e.length; n++) if (!Vr(e[n], t[n])) return !1;
		return !0;
	}
	function Qo(e, t, n, r, i, a) {
		return Vo = a, H = t, t.memoizedState = null, t.updateQueue = null, t.lanes = 0, F.H = e === null || e.memoizedState === null ? hc : gc, Go = !1, a = n(r, i), Go = !1, Wo && (a = es(t, n, r, i)), $o(e), a;
	}
	function $o(e) {
		F.H = mc;
		var t = U !== null && U.next !== null;
		if (Vo = 0, Ho = U = H = null, Uo = !1, qo = 0, Jo = null, t) throw Error(i(300));
		e === null || Nc || (e = e.dependencies, e !== null && Sa(e) && (Nc = !0));
	}
	function es(e, t, n, r) {
		H = e;
		var a = 0;
		do {
			if (Wo && (Jo = null), qo = 0, Wo = !1, 25 <= a) throw Error(i(301));
			if (a += 1, Ho = U = null, e.updateQueue != null) {
				var o = e.updateQueue;
				o.lastEffect = null, o.events = null, o.stores = null, o.memoCache != null && (o.memoCache.index = 0);
			}
			F.H = _c, o = t(n, r);
		} while (Wo);
		return o;
	}
	function ts() {
		var e = F.H, t = e.useState()[0];
		return t = typeof t.then == "function" ? cs(t) : t, e = e.useState()[0], (U === null ? null : U.memoizedState) !== e && (H.flags |= 1024), t;
	}
	function ns() {
		var e = Ko !== 0;
		return Ko = 0, e;
	}
	function rs(e, t, n) {
		t.updateQueue = e.updateQueue, t.flags &= -2053, e.lanes &= ~n;
	}
	function is(e) {
		if (Uo) {
			for (e = e.memoizedState; e !== null;) {
				var t = e.queue;
				t !== null && (t.pending = null), e = e.next;
			}
			Uo = !1;
		}
		Vo = 0, Ho = U = H = null, Wo = !1, qo = Ko = 0, Jo = null;
	}
	function as() {
		var e = {
			memoizedState: null,
			baseState: null,
			baseQueue: null,
			queue: null,
			next: null
		};
		return Ho === null ? H.memoizedState = Ho = e : Ho = Ho.next = e, Ho;
	}
	function os() {
		if (U === null) {
			var e = H.alternate;
			e = e === null ? null : e.memoizedState;
		} else e = U.next;
		var t = Ho === null ? H.memoizedState : Ho.next;
		if (t !== null) Ho = t, U = e;
		else {
			if (e === null) throw H.alternate === null ? Error(i(467)) : Error(i(310));
			U = e, e = {
				memoizedState: U.memoizedState,
				baseState: U.baseState,
				baseQueue: U.baseQueue,
				queue: U.queue,
				next: null
			}, Ho === null ? H.memoizedState = Ho = e : Ho = Ho.next = e;
		}
		return Ho;
	}
	function ss() {
		return {
			lastEffect: null,
			events: null,
			stores: null,
			memoCache: null
		};
	}
	function cs(e) {
		var t = qo;
		return qo += 1, Jo === null && (Jo = []), e = $a(Jo, e, t), t = H, (Ho === null ? t.memoizedState : Ho.next) === null && (t = t.alternate, F.H = t === null || t.memoizedState === null ? hc : gc), e;
	}
	function ls(e) {
		if (typeof e == "object" && e) {
			if (typeof e.then == "function") return cs(e);
			if (e.$$typeof === de) return;
			if (e.$$typeof === N) return wa(e);
		}
		throw Error(i(438, String(e)));
	}
	function us(e) {
		var t = null, n = H.updateQueue;
		if (n !== null && (t = n.memoCache), t == null) {
			var r = H.alternate;
			r !== null && (r = r.updateQueue, r !== null && (r = r.memoCache, r != null && (t = {
				data: r.data.map(function(e) {
					return e.slice();
				}),
				index: 0
			})));
		}
		if (t ??= {
			data: [],
			index: 0
		}, n === null && (n = ss(), H.updateQueue = n), n.memoCache = t, n = t.data[t.index], n === void 0) for (n = t.data[t.index] = Array(e), r = 0; r < e; r++) n[r] = le;
		return t.index++, n;
	}
	function ds(e, t) {
		return typeof t == "function" ? t(e) : t;
	}
	function fs(e) {
		return ps(os(), U, e);
	}
	function ps(e, t, n) {
		var r = e.queue;
		if (r === null) throw Error(i(311));
		r.lastRenderedReducer = n;
		var a = e.baseQueue, o = r.pending;
		if (o !== null) {
			if (a !== null) {
				var s = a.next;
				a.next = o.next, o.next = s;
			}
			t.baseQueue = a = o, r.pending = null;
		}
		if (o = e.baseState, a === null) e.memoizedState = o;
		else {
			t = a.next;
			var c = s = null, l = null, u = t, d = !1;
			do {
				var f = u.lane & -536870913;
				if (f === u.lane ? (Vo & f) === f : (Y & f) === f) {
					var p = u.revertLane;
					if (p === 0) l !== null && (l = l.next = {
						lane: 0,
						revertLane: 0,
						gesture: null,
						action: u.action,
						hasEagerState: u.hasEagerState,
						eagerState: u.eagerState,
						next: null
					}), f === Ra && (d = !0);
					else if ((Vo & p) === p) {
						u = u.next, p === Ra && (d = !0);
						continue;
					} else f = {
						lane: 0,
						revertLane: u.revertLane,
						gesture: null,
						action: u.action,
						hasEagerState: u.hasEagerState,
						eagerState: u.eagerState,
						next: null
					}, l === null ? (c = l = f, s = o) : l = l.next = f, H.lanes |= p, od |= p;
					f = u.action, Go && n(o, f), o = u.hasEagerState ? u.eagerState : n(o, f);
				} else p = {
					lane: f,
					revertLane: u.revertLane,
					gesture: u.gesture,
					action: u.action,
					hasEagerState: u.hasEagerState,
					eagerState: u.eagerState,
					next: null
				}, l === null ? (c = l = p, s = o) : l = l.next = p, H.lanes |= f, od |= f;
				u = u.next;
			} while (u !== null && u !== t);
			if (l === null ? s = o : l.next = c, !Vr(o, e.memoizedState) && (Nc = !0, d && (n = za, n !== null))) throw n;
			e.memoizedState = o, e.baseState = s, e.baseQueue = l, r.lastRenderedState = o;
		}
		return a === null && (r.lanes = 0), [e.memoizedState, r.dispatch];
	}
	function ms(e) {
		var t = os(), n = t.queue;
		if (n === null) throw Error(i(311));
		n.lastRenderedReducer = e;
		var r = n.dispatch, a = n.pending, o = t.memoizedState;
		if (a !== null) {
			n.pending = null;
			var s = a = a.next;
			do
				o = e(o, s.action), s = s.next;
			while (s !== a);
			Vr(o, t.memoizedState) || (Nc = !0), t.memoizedState = o, t.baseQueue === null && (t.baseState = o), n.lastRenderedState = o;
		}
		return [o, r];
	}
	function hs(e, t, n) {
		var r = H, a = os(), o = V;
		if (o) {
			if (n === void 0) throw Error(i(407));
			n = n();
		} else n = t();
		var s = !Vr((U || a).memoizedState, n);
		if (s && (a.memoizedState = n, Nc = !0), a = a.queue, Bs(vs.bind(null, r, a, e), [e]), e = a.getSnapshot !== t || s || Ho !== null && !!(Ho.memoizedState.tag & 1), Fs(e ? 9 : 8, { destroy: void 0 }, _s.bind(null, r, a, n, t), null), e) {
			if (r.flags |= 2048, q === null) throw Error(i(349));
			o || Vo & 127 || gs(r, t, n);
		}
		return n;
	}
	function gs(e, t, n) {
		e.flags |= 16384, e = {
			getSnapshot: t,
			value: n
		}, t = H.updateQueue, t === null ? (t = ss(), H.updateQueue = t, t.stores = [e]) : (n = t.stores, n === null ? t.stores = [e] : n.push(e));
	}
	function _s(e, t, n, r) {
		t.value = n, t.getSnapshot = r, ys(t) && bs(e);
	}
	function vs(e, t, n) {
		return n(function() {
			ys(t) && bs(e);
		});
	}
	function ys(e) {
		var t = e.getSnapshot;
		e = e.value;
		try {
			var n = t();
			return !Vr(e, n);
		} catch {
			return !0;
		}
	}
	function bs(e) {
		var t = Di(e, 2);
		t !== null && Pd(t, e, 2);
	}
	function xs(e) {
		var t = as();
		if (typeof e == "function") {
			var n = e;
			if (e = n(), Go) {
				Ze(!0);
				try {
					n();
				} finally {
					Ze(!1);
				}
			}
		}
		return t.memoizedState = t.baseState = e, t.queue = {
			pending: null,
			lanes: 0,
			dispatch: null,
			lastRenderedReducer: ds,
			lastRenderedState: e
		}, t;
	}
	function Ss(e, t, n, r) {
		return e.baseState = n, ps(e, U, typeof r == "function" ? r : ds);
	}
	function Cs(e, t, n, r, a) {
		if (dc(e)) throw Error(i(485));
		if (e = t.action, e !== null) {
			var o = {
				payload: a,
				action: e,
				next: null,
				isTransition: !0,
				status: "pending",
				value: null,
				reason: null,
				listeners: [],
				then: function(e) {
					o.listeners.push(e);
				}
			};
			F.T === null ? o.isTransition = !1 : n(!0), r(o), n = t.pending, n === null ? (o.next = t.pending = o, ws(t, o)) : (o.next = n.next, t.pending = n.next = o);
		}
	}
	function ws(e, t) {
		var n = t.action, r = t.payload, i = e.state;
		if (t.isTransition) {
			var a = F.T, o = {};
			o.types = a === null ? null : a.types, F.T = o;
			try {
				var s = n(i, r), c = F.S;
				c !== null && c(o, s), Ts(e, t, s);
			} catch (n) {
				Ds(e, t, n);
			} finally {
				a !== null && o.types !== null && (a.types = o.types), F.T = a;
			}
		} else try {
			a = n(i, r), Ts(e, t, a);
		} catch (n) {
			Ds(e, t, n);
		}
	}
	function Ts(e, t, n) {
		typeof n == "object" && n && typeof n.then == "function" ? n.then(function(n) {
			Es(e, t, n);
		}, function(n) {
			return Ds(e, t, n);
		}) : Es(e, t, n);
	}
	function Es(e, t, n) {
		t.status = "fulfilled", t.value = n, Os(t), e.state = n, t = e.pending, t !== null && (n = t.next, n === t ? e.pending = null : (n = n.next, t.next = n, ws(e, n)));
	}
	function Ds(e, t, n) {
		var r = e.pending;
		if (e.pending = null, r !== null) {
			r = r.next;
			do
				t.status = "rejected", t.reason = n, Os(t), t = t.next;
			while (t !== r);
		}
		e.action = null;
	}
	function Os(e) {
		e = e.listeners;
		for (var t = 0; t < e.length; t++) (0, e[t])();
	}
	function ks(e, t) {
		return t;
	}
	function As(e, t) {
		if (V) {
			var n = q.formState;
			if (n !== null) {
				e: {
					var r = H;
					if (V) {
						if (B) {
							t: {
								for (var i = B, a = aa; i.nodeType !== 8;) if (!a || (i = lm(i.nextSibling), i === null)) {
									i = null;
									break t;
								}
								a = i.data, i = a === "F!" || a === "F" ? i : null;
							}
							if (i) {
								B = lm(i.nextSibling), r = i.data === "F!";
								break e;
							}
						}
						sa(r);
					}
					r = !1;
				}
				r && (t = n[0]);
			}
		}
		return n = as(), n.memoizedState = n.baseState = t, r = {
			pending: null,
			lanes: 0,
			dispatch: null,
			lastRenderedReducer: ks,
			lastRenderedState: t
		}, n.queue = r, n = cc.bind(null, H, r), r.dispatch = n, r = xs(!1), a = uc.bind(null, H, !1, r.queue), r = as(), i = {
			state: t,
			dispatch: null,
			action: e,
			pending: null
		}, r.queue = i, n = Cs.bind(null, H, i, a, n), i.dispatch = n, r.memoizedState = e, [
			t,
			n,
			!1
		];
	}
	function js(e) {
		return Ms(os(), U, e);
	}
	function Ms(e, t, n) {
		if (t = ps(e, t, ks)[0], e = fs(ds)[0], typeof t == "object" && t && typeof t.then == "function") try {
			var r = cs(t);
		} catch (e) {
			throw e === Ja ? Xa : e;
		}
		else r = t;
		t = os();
		var i = t.queue, a = i.dispatch;
		return n !== t.memoizedState && (H.flags |= 2048, Fs(9, { destroy: void 0 }, Ns.bind(null, i, n), null)), [
			r,
			a,
			e
		];
	}
	function Ns(e, t) {
		e.action = t;
	}
	function Ps(e) {
		var t = os(), n = U;
		if (n !== null) return Ms(t, n, e);
		os(), t = t.memoizedState, n = os();
		var r = n.queue.dispatch;
		return n.memoizedState = e, [
			t,
			r,
			!1
		];
	}
	function Fs(e, t, n, r) {
		return e = {
			tag: e,
			create: n,
			deps: r,
			inst: t,
			next: null
		}, t = H.updateQueue, t === null && (t = ss(), H.updateQueue = t), n = t.lastEffect, n === null ? t.lastEffect = e.next = e : (r = n.next, n.next = e, e.next = r, t.lastEffect = e), e;
	}
	function Is() {
		return os().memoizedState;
	}
	function Ls(e, t, n, r) {
		var i = as();
		H.flags |= e, i.memoizedState = Fs(1 | t, { destroy: void 0 }, n, r === void 0 ? null : r);
	}
	function Rs(e, t, n, r) {
		var i = os();
		r = r === void 0 ? null : r;
		var a = i.memoizedState.inst;
		U !== null && r !== null && Zo(r, U.memoizedState.deps) ? i.memoizedState = Fs(t, a, n, r) : (H.flags |= e, i.memoizedState = Fs(1 | t, a, n, r));
	}
	function zs(e, t) {
		Ls(8390656, 8, e, t);
	}
	function Bs(e, t) {
		Rs(2048, 8, e, t);
	}
	function Vs(e) {
		H.flags |= 4;
		var t = H.updateQueue;
		if (t === null) t = ss(), H.updateQueue = t, t.events = [e];
		else {
			var n = t.events;
			n === null ? t.events = [e] : n.push(e);
		}
	}
	function Hs(e) {
		var t = os().memoizedState;
		return Vs({
			ref: t,
			nextImpl: e
		}), function() {
			if (K & 2) throw Error(i(440));
			return t.impl.apply(void 0, arguments);
		};
	}
	function Us(e, t) {
		return Rs(4, 2, e, t);
	}
	function Ws(e, t) {
		return Rs(4, 4, e, t);
	}
	function Gs(e, t) {
		if (typeof t == "function") {
			e = e();
			var n = t(e);
			return function() {
				typeof n == "function" ? n() : t(null);
			};
		}
		if (t != null) return e = e(), t.current = e, function() {
			t.current = null;
		};
	}
	function Ks(e, t, n) {
		n = n == null ? null : n.concat([e]), Rs(4, 4, Gs.bind(null, t, e), n);
	}
	function qs() {}
	function Js(e, t) {
		var n = os();
		t = t === void 0 ? null : t;
		var r = n.memoizedState;
		return t !== null && Zo(t, r[1]) ? r[0] : (n.memoizedState = [e, t], e);
	}
	function Ys(e, t) {
		var n = os();
		t = t === void 0 ? null : t;
		var r = n.memoizedState;
		if (t !== null && Zo(t, r[1])) return r[0];
		if (r = e(), Go) {
			Ze(!0);
			try {
				e();
			} finally {
				Ze(!1);
			}
		}
		return n.memoizedState = [r, t], r;
	}
	function Xs(e, t, n) {
		return n === void 0 || Vo & 0x40000000 && !(Y & 261930) ? e.memoizedState = t : (e.memoizedState = n, e = Md(), H.lanes |= e, od |= e, n);
	}
	function Zs(e, t, n, r) {
		return Vr(n, t) ? n : To.current === null ? !(Vo & 106) || Vo & 0x40000000 && !(Y & 261930) ? (Nc = !0, e.memoizedState = n) : (e = Md(), H.lanes |= e, od |= e, t) : (e = Xs(e, n, r), Vr(e, t) || (Nc = !0), e);
	}
	function Qs(e, t, n, r, i) {
		var a = I.p;
		I.p = a !== 0 && 8 > a ? a : 8;
		var o = F.T, s = {};
		s.types = o === null ? null : o.types, F.T = s, uc(e, !1, t, n);
		try {
			var c = i(), l = F.S;
			l !== null && l(s, c), typeof c == "object" && c && typeof c.then == "function" ? lc(e, t, Ha(c, r), jd(e)) : lc(e, t, r, jd(e));
		} catch (n) {
			lc(e, t, {
				then: function() {},
				status: "rejected",
				reason: n
			}, jd());
		} finally {
			I.p = a, o !== null && s.types !== null && (o.types = s.types), F.T = o;
		}
	}
	function $s() {}
	function ec(e, t, n, r) {
		if (e.tag !== 5) throw Error(i(476));
		Qs(e, tc(e).queue, t, ge, n === null ? $s : function() {
			return nc(e), n(r);
		});
	}
	function tc(e) {
		var t = e.memoizedState;
		if (t !== null) return t;
		t = {
			memoizedState: ge,
			baseState: ge,
			baseQueue: null,
			queue: {
				pending: null,
				lanes: 0,
				dispatch: null,
				lastRenderedReducer: ds,
				lastRenderedState: ge
			},
			next: null
		};
		var n = {};
		return t.next = {
			memoizedState: n,
			baseState: n,
			baseQueue: null,
			queue: {
				pending: null,
				lanes: 0,
				dispatch: null,
				lastRenderedReducer: ds,
				lastRenderedState: n
			},
			next: null
		}, e.memoizedState = t, e = e.alternate, e !== null && (e.memoizedState = t), t;
	}
	function nc(e) {
		var t = tc(e);
		t.next === null && (t = e.alternate.memoizedState), lc(e, t.next.queue, {}, jd());
	}
	function rc() {
		return wa(sh);
	}
	function ic() {
		return os().memoizedState;
	}
	function ac() {
		return os().memoizedState;
	}
	function oc(e) {
		for (var t = e.return; t !== null;) {
			switch (t.tag) {
				case 24:
				case 3:
					var n = jd();
					e = go(n);
					var r = _o(t, e, n);
					r !== null && (Pd(r, t, n), vo(r, t, n)), t = { cache: ja() }, e.payload = t;
					return;
			}
			t = t.return;
		}
	}
	function sc(e, t, n) {
		var r = jd();
		n = {
			lane: r,
			revertLane: 0,
			gesture: null,
			action: n,
			hasEagerState: !1,
			eagerState: null,
			next: null
		}, dc(e) ? fc(t, n) : (n = Ei(e, t, n, r), n !== null && (Pd(n, e, r), pc(n, t, r)));
	}
	function cc(e, t, n) {
		lc(e, t, n, jd());
	}
	function lc(e, t, n, r) {
		var i = {
			lane: r,
			revertLane: 0,
			gesture: null,
			action: n,
			hasEagerState: !1,
			eagerState: null,
			next: null
		};
		if (dc(e)) fc(t, i);
		else {
			var a = e.alternate;
			if (e.lanes === 0 && (a === null || a.lanes === 0) && (a = t.lastRenderedReducer, a !== null)) try {
				var o = t.lastRenderedState, s = a(o, n);
				if (i.hasEagerState = !0, i.eagerState = s, Vr(s, o)) return Ti(e, t, i, 0), q === null && wi(), !1;
			} catch {}
			if (n = Ei(e, t, i, r), n !== null) return Pd(n, e, r), pc(n, t, r), !0;
		}
		return !1;
	}
	function uc(e, t, n, r) {
		if (r = {
			lane: 2,
			revertLane: Pf(),
			gesture: null,
			action: r,
			hasEagerState: !1,
			eagerState: null,
			next: null
		}, dc(e)) {
			if (t) throw Error(i(479));
		} else t = Ei(e, n, r, 2), t !== null && Pd(t, e, 2);
	}
	function dc(e) {
		var t = e.alternate;
		return e === H || t !== null && t === H;
	}
	function fc(e, t) {
		Wo = Uo = !0;
		var n = e.pending;
		n === null ? t.next = t : (t.next = n.next, n.next = t), e.pending = t;
	}
	function pc(e, t, n) {
		if (n & 4194048) {
			var r = t.lanes;
			r &= e.pendingLanes, n |= r, t.lanes = n, ht(e, n);
		}
	}
	var mc = {
		readContext: wa,
		use: ls,
		useCallback: Xo,
		useContext: Xo,
		useEffect: Xo,
		useImperativeHandle: Xo,
		useLayoutEffect: Xo,
		useInsertionEffect: Xo,
		useMemo: Xo,
		useReducer: Xo,
		useRef: Xo,
		useState: Xo,
		useDebugValue: Xo,
		useDeferredValue: Xo,
		useTransition: Xo,
		useSyncExternalStore: Xo,
		useId: Xo,
		useHostTransitionStatus: Xo,
		useFormState: Xo,
		useActionState: Xo,
		useOptimistic: Xo,
		useMemoCache: Xo,
		useCacheRefresh: Xo,
		useEffectEvent: Xo
	}, hc = {
		readContext: wa,
		use: ls,
		useCallback: function(e, t) {
			return as().memoizedState = [e, t === void 0 ? null : t], e;
		},
		useContext: wa,
		useEffect: zs,
		useImperativeHandle: function(e, t, n) {
			n = n == null ? null : n.concat([e]), Ls(4194308, 4, Gs.bind(null, t, e), n);
		},
		useLayoutEffect: function(e, t) {
			return Ls(4194308, 4, e, t);
		},
		useInsertionEffect: function(e, t) {
			Ls(4, 2, e, t);
		},
		useMemo: function(e, t) {
			var n = as();
			t = t === void 0 ? null : t;
			var r = e();
			if (Go) {
				Ze(!0);
				try {
					e();
				} finally {
					Ze(!1);
				}
			}
			return n.memoizedState = [r, t], r;
		},
		useReducer: function(e, t, n) {
			var r = as();
			if (n !== void 0) {
				var i = n(t);
				if (Go) {
					Ze(!0);
					try {
						n(t);
					} finally {
						Ze(!1);
					}
				}
			} else i = t;
			return r.memoizedState = r.baseState = i, e = {
				pending: null,
				lanes: 0,
				dispatch: null,
				lastRenderedReducer: e,
				lastRenderedState: i
			}, r.queue = e, e = e.dispatch = sc.bind(null, H, e), [r.memoizedState, e];
		},
		useRef: function(e) {
			var t = as();
			return e = { current: e }, t.memoizedState = e;
		},
		useState: function(e) {
			e = xs(e);
			var t = e.queue, n = cc.bind(null, H, t);
			return t.dispatch = n, [e.memoizedState, n];
		},
		useDebugValue: qs,
		useDeferredValue: function(e, t) {
			return Xs(as(), e, t);
		},
		useTransition: function() {
			var e = xs(!1);
			return e = Qs.bind(null, H, e.queue, !0, !1), as().memoizedState = e, [!1, e];
		},
		useSyncExternalStore: function(e, t, n) {
			var r = H, a = as();
			if (V) {
				if (n === void 0) throw Error(i(407));
				n = n();
			} else {
				if (n = t(), q === null) throw Error(i(349));
				Y & 127 || gs(r, t, n);
			}
			a.memoizedState = n;
			var o = {
				value: n,
				getSnapshot: t
			};
			return a.queue = o, zs(vs.bind(null, r, o, e), [e]), r.flags |= 2048, Fs(9, { destroy: void 0 }, _s.bind(null, r, o, n, t), null), n;
		},
		useId: function() {
			var e = as(), t = q.identifierPrefix;
			if (V) {
				var n = Zi, r = Xi;
				n = (r & ~(1 << 32 - Qe(r) - 1)).toString(32) + n, t = "_" + t + "R_" + n, n = Ko++, 0 < n && (t += "H" + n.toString(32)), t += "_";
			} else n = Yo++, t = "_" + t + "r_" + n.toString(32) + "_";
			return e.memoizedState = t;
		},
		useHostTransitionStatus: rc,
		useFormState: As,
		useActionState: As,
		useOptimistic: function(e) {
			var t = as();
			t.memoizedState = t.baseState = e;
			var n = {
				pending: null,
				lanes: 0,
				dispatch: null,
				lastRenderedReducer: null,
				lastRenderedState: null
			};
			return t.queue = n, t = uc.bind(null, H, !0, n), n.dispatch = t, [e, t];
		},
		useMemoCache: us,
		useCacheRefresh: function() {
			return as().memoizedState = oc.bind(null, H);
		},
		useEffectEvent: function(e) {
			var t = as(), n = { impl: e };
			return t.memoizedState = n, function() {
				if (K & 2) throw Error(i(440));
				return n.impl.apply(void 0, arguments);
			};
		}
	}, gc = {
		readContext: wa,
		use: ls,
		useCallback: Js,
		useContext: wa,
		useEffect: Bs,
		useImperativeHandle: Ks,
		useInsertionEffect: Us,
		useLayoutEffect: Ws,
		useMemo: Ys,
		useReducer: fs,
		useRef: Is,
		useState: function() {
			return fs(ds);
		},
		useDebugValue: qs,
		useDeferredValue: function(e, t) {
			return Zs(os(), U.memoizedState, e, t);
		},
		useTransition: function() {
			var e = fs(ds)[0], t = os().memoizedState;
			return [typeof e == "boolean" ? e : cs(e), t];
		},
		useSyncExternalStore: hs,
		useId: ic,
		useHostTransitionStatus: rc,
		useFormState: js,
		useActionState: js,
		useOptimistic: function(e, t) {
			return Ss(os(), U, e, t);
		},
		useMemoCache: us,
		useCacheRefresh: ac,
		useEffectEvent: Hs
	}, _c = {
		readContext: wa,
		use: ls,
		useCallback: Js,
		useContext: wa,
		useEffect: Bs,
		useImperativeHandle: Ks,
		useInsertionEffect: Us,
		useLayoutEffect: Ws,
		useMemo: Ys,
		useReducer: ms,
		useRef: Is,
		useState: function() {
			return ms(ds);
		},
		useDebugValue: qs,
		useDeferredValue: function(e, t) {
			var n = os();
			return U === null ? Xs(n, e, t) : Zs(n, U.memoizedState, e, t);
		},
		useTransition: function() {
			var e = ms(ds)[0], t = os().memoizedState;
			return [typeof e == "boolean" ? e : cs(e), t];
		},
		useSyncExternalStore: hs,
		useId: ic,
		useHostTransitionStatus: rc,
		useFormState: Ps,
		useActionState: Ps,
		useOptimistic: function(e, t) {
			var n = os();
			return U === null ? (n.baseState = e, [e, n.queue.dispatch]) : Ss(n, U, e, t);
		},
		useMemoCache: us,
		useCacheRefresh: ac,
		useEffectEvent: Hs
	};
	function vc(e, t, n, r) {
		t = e.memoizedState, n = n(r, t), n = n == null ? t : D({}, t, n), e.memoizedState = n, e.lanes === 0 && (e.updateQueue.baseState = n);
	}
	var yc = {
		enqueueSetState: function(e, t, n) {
			e = e._reactInternals;
			var r = jd(), i = go(r);
			i.payload = t, n != null && (i.callback = n), t = _o(e, i, r), t !== null && (Pd(t, e, r), vo(t, e, r));
		},
		enqueueReplaceState: function(e, t, n) {
			e = e._reactInternals;
			var r = jd(), i = go(r);
			i.tag = 1, i.payload = t, n != null && (i.callback = n), t = _o(e, i, r), t !== null && (Pd(t, e, r), vo(t, e, r));
		},
		enqueueForceUpdate: function(e, t) {
			e = e._reactInternals;
			var n = jd(), r = go(n);
			r.tag = 2, t != null && (r.callback = t), t = _o(e, r, n), t !== null && (Pd(t, e, n), vo(t, e, n));
		}
	};
	function bc(e, t, n, r, i, a, o) {
		return e = e.stateNode, typeof e.shouldComponentUpdate == "function" ? e.shouldComponentUpdate(r, a, o) : t.prototype && t.prototype.isPureReactComponent ? !Hr(n, r) || !Hr(i, a) : !0;
	}
	function xc(e, t, n, r) {
		e = t.state, typeof t.componentWillReceiveProps == "function" && t.componentWillReceiveProps(n, r), typeof t.UNSAFE_componentWillReceiveProps == "function" && t.UNSAFE_componentWillReceiveProps(n, r), t.state !== e && yc.enqueueReplaceState(t, t.state, null);
	}
	function Sc(e, t) {
		var n = t;
		if ("ref" in t) for (var r in n = {}, t) r !== "ref" && (n[r] = t[r]);
		if (e = e.defaultProps) for (var i in n === t && (n = D({}, n)), e) n[i] === void 0 && (n[i] = e[i]);
		return n;
	}
	function Cc(e) {
		bi(e);
	}
	function wc(e) {
		console.error(e);
	}
	function Tc(e) {
		bi(e);
	}
	function Ec(e, t) {
		try {
			(0, e.onUncaughtError)(t.value, { componentStack: t.stack });
		} catch (e) {
			setTimeout(function() {
				throw e;
			});
		}
	}
	function Dc(e, t, n) {
		try {
			(0, e.onCaughtError)(n.value, {
				componentStack: n.stack,
				errorBoundary: t.tag === 1 ? t.stateNode : null
			});
		} catch (e) {
			setTimeout(function() {
				throw e;
			});
		}
	}
	function Oc(e, t, n) {
		return n = go(n), n.tag = 3, n.payload = { element: null }, n.callback = function() {
			Ec(e, t);
		}, n;
	}
	function kc(e) {
		return e = go(e), e.tag = 3, e;
	}
	function Ac(e, t, n, r) {
		var i = n.type.getDerivedStateFromError;
		if (typeof i == "function") {
			var a = r.value;
			e.payload = function() {
				return i(a);
			}, e.callback = function() {
				Dc(t, n, r);
			};
		}
		var o = n.stateNode;
		o !== null && typeof o.componentDidCatch == "function" && (e.callback = function() {
			Dc(t, n, r), typeof i != "function" && (vd === null ? vd = /* @__PURE__ */ new Set([this]) : vd.add(this));
			var e = r.stack;
			this.componentDidCatch(r.value, { componentStack: e === null ? "" : e });
		});
	}
	function jc(e, t, n, r, a) {
		if (n.flags |= 32768, typeof r == "object" && r && typeof r.then == "function") {
			if (t = n.alternate, t !== null && xa(t, n, a, !0), n = Ao.current, n !== null) {
				switch (n.tag) {
					case 31:
					case 13:
					case 19: return jo === null ? Kd() : n.alternate === null && ad === 0 && (ad = 3), n.flags &= -257, n.flags |= 65536, n.lanes = a, r === Za ? n.flags |= 16384 : (t = n.updateQueue, t === null ? n.updateQueue = /* @__PURE__ */ new Set([r]) : t.add(r), mf(e, r, a)), !1;
					case 22: return n.flags |= 65536, r === Za ? n.flags |= 16384 : (t = n.updateQueue, t === null ? (t = {
						transitions: null,
						markerInstances: null,
						retryQueue: /* @__PURE__ */ new Set([r])
					}, n.updateQueue = t) : (n = t.retryQueue, n === null ? t.retryQueue = /* @__PURE__ */ new Set([r]) : n.add(r)), mf(e, r, a)), !1;
				}
				throw Error(i(435, n.tag));
			}
			return mf(e, r, a), Kd(), !1;
		}
		if (V) return t = Ao.current, t === null ? (r !== oa && (t = Error(i(423), { cause: r }), pa(Hi(t, n))), e = e.current.alternate, e.flags |= 65536, a &= -a, e.lanes |= a, r = Hi(r, n), a = Oc(e.stateNode, r, a), yo(e, a), ad !== 4 && (ad = 2)) : (!(t.flags & 65536) && (t.flags |= 256), t.flags |= 65536, t.lanes = a, r !== oa && (e = Error(i(422), { cause: r }), pa(Hi(e, n)))), !1;
		var o = Error(i(520), { cause: r });
		if (o = Hi(o, n), dd === null ? dd = [o] : dd.push(o), ad !== 4 && (ad = 2), t === null) return !0;
		r = Hi(r, n), n = t;
		do {
			switch (n.tag) {
				case 3: return n.flags |= 65536, e = a & -a, n.lanes |= e, e = Oc(n.stateNode, r, e), yo(n, e), !1;
				case 1:
					if (t = n.type, o = n.stateNode, !(n.flags & 128) && (typeof t.getDerivedStateFromError == "function" || o !== null && typeof o.componentDidCatch == "function" && (vd === null || !vd.has(o)))) return n.flags |= 65536, a &= -a, n.lanes |= a, a = kc(a), Ac(a, e, n, r), yo(n, a), !1;
					break;
				case 22: if (n.memoizedState !== null) return n.flags |= 65536, !1;
			}
			n = n.return;
		} while (n !== null);
		return !1;
	}
	var Mc = Error(i(461)), Nc = !1;
	function Pc(e, t, n, r) {
		t.child = e === null ? fo(t, null, n, r) : uo(t, e.child, n, r);
	}
	function Fc(e, t, n, r, i) {
		n = n.render;
		var a = t.ref;
		if ("ref" in r) {
			var o = {};
			for (var s in r) s !== "ref" && (o[s] = r[s]);
		} else o = r;
		return Ca(t), r = Qo(e, t, n, o, a, i), s = ns(), e !== null && !Nc ? (rs(e, t, i), ll(e, t, i)) : (V && s && ea(t), t.flags |= 1, Pc(e, t, r, i), t.child);
	}
	function Ic(e, t, n, r, i) {
		if (e === null) {
			var a = n.type;
			return typeof a == "function" && !Ni(a) && a.defaultProps === void 0 && n.compare === null ? (t.tag = 15, t.type = a, Lc(e, t, a, r, i)) : (e = Ii(n.type, null, r, t, t.mode, i), e.ref = t.ref, e.return = t, t.child = e);
		}
		if (a = e.child, !ul(e, i)) {
			var o = a.memoizedProps;
			if (n = n.compare, n = n === null ? Hr : n, n(o, r) && e.ref === t.ref) return ll(e, t, i);
		}
		return t.flags |= 1, e = Pi(a, r), e.ref = t.ref, e.return = t, t.child = e;
	}
	function Lc(e, t, n, r, i) {
		if (e !== null) {
			var a = e.memoizedProps;
			if (Hr(a, r) && e.ref === t.ref) {
				if (Nc = !1, t.pendingProps = r = a, ul(e, i)) e.flags & 131072 && (Nc = !0);
				else return t.lanes = e.lanes, ll(e, t, i);
			}
		}
		return Gc(e, t, n, r, i);
	}
	function Rc(e, t, n, r) {
		var i = r.children, a = e === null ? null : e.memoizedState;
		if (e === null && t.stateNode === null && (t.stateNode = {
			_visibility: 1,
			_pendingMarkers: null,
			_retryCache: null,
			_transitions: null
		}), r.mode === "hidden") {
			if (t.flags & 128) {
				if (a = a === null ? n : a.baseLanes | n, e !== null) {
					for (r = t.child = e.child, i = 0; r !== null;) i = i | r.lanes | r.childLanes, r = r.sibling;
					r = i & ~a;
				} else r = 0, t.child = null;
				return Bc(e, t, a, n, r);
			}
			if (n & 536870912) t.memoizedState = {
				baseLanes: 0,
				cachePool: null
			}, e !== null && Ka(t, a === null ? null : a.cachePool), a === null ? Oo() : Do(t, a), Po(t);
			else return r = t.lanes = 536870912, Bc(e, t, a === null ? n : a.baseLanes | n, n, r);
		} else a === null ? (e !== null && Ka(t, null), Oo(), Fo()) : (Ka(t, a.cachePool), Do(t, a), Fo(), t.memoizedState = null);
		return Pc(e, t, i, n), t.child;
	}
	function zc(e, t) {
		return e !== null && e.tag === 22 || t.stateNode !== null || (t.stateNode = {
			_visibility: 1,
			_pendingMarkers: null,
			_retryCache: null,
			_transitions: null
		}), t.sibling;
	}
	function Bc(e, t, n, r, i) {
		var a = Ga();
		return a = a === null ? null : {
			parent: Aa._currentValue,
			pool: a
		}, t.memoizedState = {
			baseLanes: n,
			cachePool: a
		}, e !== null && Ka(t, null), Oo(), Po(t), e !== null && xa(e, t, r, !0), t.childLanes = i, null;
	}
	function Vc(e, t) {
		return t = el({
			mode: t.mode,
			children: t.children
		}, e.mode), t.ref = e.ref, e.child = t, t.return = e, t;
	}
	function Hc(e, t, n) {
		return uo(t, e.child, null, n), e = Vc(t, t.pendingProps), e.flags |= 2, Io(t), t.memoizedState = null, e;
	}
	function Uc(e, t, n) {
		var r = t.pendingProps, a = !!(t.flags & 128);
		if (t.flags &= -129, e === null) {
			if (V) {
				if (r.mode === "hidden") return e = Vc(t, r), t.lanes = 536870912, e.memoizedState = {
					baseLanes: 0,
					cachePool: null
				}, zc(null, e);
				if (No(t), (e = B) ? (e = am(e, aa), e = e !== null && e.data === "&" ? e : null, e !== null && (t.memoizedState = {
					dehydrated: e,
					treeContext: Yi === null ? null : {
						id: Xi,
						overflow: Zi
					},
					retryLane: 536870912,
					hydrationErrors: null
				}, n = zi(e), n.return = t, t.child = n, ra = t, B = null)) : e = null, e === null) throw sa(t);
				return t.lanes = 536870912, null;
			}
			return Vc(t, r);
		}
		var o = e.memoizedState;
		if (o !== null) {
			var s = o.dehydrated;
			if (No(t), a) {
				if (t.flags & 256) t.flags &= -257, t = Hc(e, t, n);
				else if (t.memoizedState !== null) t.child = e.child, t.flags |= 128, t = null;
				else throw Error(i(558));
			} else if (Nc || xa(e, t, n, !1), a = (n & e.childLanes) !== 0, Nc || a) {
				if (To.current === null) {
					if (r = q, r !== null && (s = gt(r, n), s !== 0 && s !== o.retryLane)) throw o.retryLane = s, Di(e, s), Pd(r, e, s), Mc;
					Kd();
				}
				t = Hc(e, t, n);
			} else e = o.treeContext, B = lm(s.nextSibling), ra = t, V = !0, ia = null, aa = !1, e !== null && na(t, e), t = Vc(t, r), t.flags |= 0x8001000;
			return t;
		}
		return e = Pi(e.child, {
			mode: r.mode,
			children: r.children
		}), e.ref = t.ref, t.child = e, e.return = t, e;
	}
	function Wc(e, t) {
		var n = t.ref;
		if (n === null) e !== null && e.ref !== null && (t.flags |= 4194816);
		else {
			if (typeof n != "function" && typeof n != "object") throw Error(i(284));
			(e === null || e.ref !== n) && (t.flags |= 4194816);
		}
	}
	function Gc(e, t, n, r, i) {
		return Ca(t), n = Qo(e, t, n, r, void 0, i), r = ns(), e !== null && !Nc ? (rs(e, t, i), ll(e, t, i)) : (V && r && ea(t), t.flags |= 1, Pc(e, t, n, i), t.child);
	}
	function Kc(e, t, n, r, i, a) {
		return Ca(t), t.updateQueue = null, n = es(t, r, n, i), $o(e), r = ns(), e !== null && !Nc ? (rs(e, t, a), ll(e, t, a)) : (V && r && ea(t), t.flags |= 1, Pc(e, t, n, a), t.child);
	}
	function qc(e, t, n, r, i) {
		if (Ca(t), t.stateNode === null) {
			var a = Ai, o = n.contextType;
			typeof o == "object" && o && (a = wa(o)), a = new n(r, a), t.memoizedState = a.state !== null && a.state !== void 0 ? a.state : null, a.updater = yc, t.stateNode = a, a._reactInternals = t, a = t.stateNode, a.props = r, a.state = t.memoizedState, a.refs = {}, mo(t), o = n.contextType, a.context = typeof o == "object" && o ? wa(o) : Ai, a.state = t.memoizedState, o = n.getDerivedStateFromProps, typeof o == "function" && (vc(t, n, o, r), a.state = t.memoizedState), typeof n.getDerivedStateFromProps == "function" || typeof a.getSnapshotBeforeUpdate == "function" || typeof a.UNSAFE_componentWillMount != "function" && typeof a.componentWillMount != "function" || (o = a.state, typeof a.componentWillMount == "function" && a.componentWillMount(), typeof a.UNSAFE_componentWillMount == "function" && a.UNSAFE_componentWillMount(), o !== a.state && yc.enqueueReplaceState(a, a.state, null), So(t, r, a, i), xo(), a.state = t.memoizedState), typeof a.componentDidMount == "function" && (t.flags |= 4194308), r = !0;
		} else if (e === null) {
			a = t.stateNode;
			var s = t.memoizedProps, c = Sc(n, s);
			a.props = c;
			var l = a.context, u = n.contextType;
			o = Ai, typeof u == "object" && u && (o = wa(u));
			var d = n.getDerivedStateFromProps;
			u = typeof d == "function" || typeof a.getSnapshotBeforeUpdate == "function", s = t.pendingProps !== s, u || typeof a.UNSAFE_componentWillReceiveProps != "function" && typeof a.componentWillReceiveProps != "function" || (s || l !== o) && xc(t, a, r, o), po = !1;
			var f = t.memoizedState;
			a.state = f, So(t, r, a, i), xo(), l = t.memoizedState, s || f !== l || po ? (typeof d == "function" && (vc(t, n, d, r), l = t.memoizedState), (c = po || bc(t, n, c, r, f, l, o)) ? (u || typeof a.UNSAFE_componentWillMount != "function" && typeof a.componentWillMount != "function" || (typeof a.componentWillMount == "function" && a.componentWillMount(), typeof a.UNSAFE_componentWillMount == "function" && a.UNSAFE_componentWillMount()), typeof a.componentDidMount == "function" && (t.flags |= 4194308)) : (typeof a.componentDidMount == "function" && (t.flags |= 4194308), t.memoizedProps = r, t.memoizedState = l), a.props = r, a.state = l, a.context = o, r = c) : (typeof a.componentDidMount == "function" && (t.flags |= 4194308), r = !1);
		} else {
			a = t.stateNode, ho(e, t), o = t.memoizedProps, u = Sc(n, o), a.props = u, d = t.pendingProps, f = a.context, l = n.contextType, c = Ai, typeof l == "object" && l && (c = wa(l)), s = n.getDerivedStateFromProps, (l = typeof s == "function" || typeof a.getSnapshotBeforeUpdate == "function") || typeof a.UNSAFE_componentWillReceiveProps != "function" && typeof a.componentWillReceiveProps != "function" || (o !== d || f !== c) && xc(t, a, r, c), po = !1, f = t.memoizedState, a.state = f, So(t, r, a, i), xo();
			var p = t.memoizedState;
			o !== d || f !== p || po || e !== null && e.dependencies !== null && Sa(e.dependencies) ? (typeof s == "function" && (vc(t, n, s, r), p = t.memoizedState), (u = po || bc(t, n, u, r, f, p, c) || e !== null && e.dependencies !== null && Sa(e.dependencies)) ? (l || typeof a.UNSAFE_componentWillUpdate != "function" && typeof a.componentWillUpdate != "function" || (typeof a.componentWillUpdate == "function" && a.componentWillUpdate(r, p, c), typeof a.UNSAFE_componentWillUpdate == "function" && a.UNSAFE_componentWillUpdate(r, p, c)), typeof a.componentDidUpdate == "function" && (t.flags |= 4), typeof a.getSnapshotBeforeUpdate == "function" && (t.flags |= 1024)) : (typeof a.componentDidUpdate != "function" || o === e.memoizedProps && f === e.memoizedState || (t.flags |= 4), typeof a.getSnapshotBeforeUpdate != "function" || o === e.memoizedProps && f === e.memoizedState || (t.flags |= 1024), t.memoizedProps = r, t.memoizedState = p), a.props = r, a.state = p, a.context = c, r = u) : (typeof a.componentDidUpdate != "function" || o === e.memoizedProps && f === e.memoizedState || (t.flags |= 4), typeof a.getSnapshotBeforeUpdate != "function" || o === e.memoizedProps && f === e.memoizedState || (t.flags |= 1024), r = !1);
		}
		return a = r, Wc(e, t), r = !!(t.flags & 128), a || r ? (a = t.stateNode, n = r && typeof n.getDerivedStateFromError != "function" ? null : a.render(), t.flags |= 1, e !== null && r ? (t.child = uo(t, e.child, null, i), t.child = uo(t, null, n, i)) : Pc(e, t, n, i), t.memoizedState = a.state, e = t.child) : e = ll(e, t, i), e;
	}
	function Jc(e, t, n, r) {
		return da(), t.flags |= 256, Pc(e, t, n, r), t.child;
	}
	var Yc = {
		dehydrated: null,
		treeContext: null,
		retryLane: 0,
		hydrationErrors: null
	};
	function Xc(e) {
		return {
			baseLanes: e,
			cachePool: qa()
		};
	}
	function Zc(e, t, n) {
		return e = e === null ? 0 : e.childLanes & ~n, t && (e |= ld), e;
	}
	function Qc(e, t, n) {
		var r = t.pendingProps, i = !1, a = !!(t.flags & 128), o;
		if ((o = a) || (o = e !== null && e.memoizedState === null ? !1 : !!(Lo.current & 2)), o && (i = !0, t.flags &= -129), o = !!(t.flags & 32), t.flags &= -33, e === null) {
			if (V) {
				if (i ? Mo(t) : Fo(), (e = B) ? (e = am(e, aa), e = e !== null && e.data !== "&" ? e : null, e !== null && (t.memoizedState = {
					dehydrated: e,
					treeContext: Yi === null ? null : {
						id: Xi,
						overflow: Zi
					},
					retryLane: 536870912,
					hydrationErrors: null
				}, n = zi(e), n.return = t, t.child = n, ra = t, B = null)) : e = null, e === null) throw sa(t);
				return t.lanes = sm(e) ? 32 : 536870912, null;
			}
			return a = r.children, r = r.fallback, i ? (Fo(), i = t.mode, a = el({
				mode: "hidden",
				children: a
			}, i), r = Li(r, i, n, null), a.return = t, r.return = t, a.sibling = r, t.child = a, r = t.child, r.memoizedState = Xc(n), r.childLanes = Zc(e, o, n), t.memoizedState = Yc, zc(null, r)) : (Mo(t), $c(t, a));
		}
		var s = e.memoizedState;
		if (s !== null) {
			var c = s.dehydrated;
			if (c !== null) return nl(e, t, a, o, r, c, s, n);
		}
		return i ? (Fo(), i = r.fallback, a = t.mode, s = e.child, c = s.sibling, r = Pi(s, {
			mode: "hidden",
			children: r.children
		}), r.subtreeFlags = s.subtreeFlags & 0x47f00000, c === null ? (i = Li(i, a, n, null), i.flags |= 2) : i = Pi(c, i), i.return = t, r.return = t, r.sibling = i, t.child = r, zc(null, r), r = t.child, i = e.child.memoizedState, i === null ? i = Xc(n) : (a = i.cachePool, a === null ? a = qa() : (s = Aa._currentValue, a = a.parent === s ? a : {
			parent: s,
			pool: s
		}), i = {
			baseLanes: i.baseLanes | n,
			cachePool: a
		}), r.memoizedState = i, r.childLanes = Zc(e, o, n), t.memoizedState = Yc, zc(e.child, r)) : (Mo(t), n = e.child, e = n.sibling, n = Pi(n, {
			mode: "visible",
			children: r.children
		}), n.return = t, n.sibling = null, e !== null && (o = t.deletions, o === null ? (t.deletions = [e], t.flags |= 16) : o.push(e)), t.child = n, t.memoizedState = null, n);
	}
	function $c(e, t) {
		return t = el({
			mode: "visible",
			children: t
		}, e.mode), t.return = e, e.child = t;
	}
	function el(e, t) {
		return e = Mi(22, e, null, t), e.lanes = 0, e;
	}
	function tl(e, t, n) {
		return uo(t, e.child, null, n), e = $c(t, t.pendingProps.children), e.flags |= 2, t.memoizedState = null, e;
	}
	function nl(e, t, n, r, a, o, s, c) {
		if (n) return t.flags & 256 ? (Mo(t), t.flags &= -257, tl(e, t, c)) : t.memoizedState === null ? (Fo(), o = a.fallback, s = t.mode, a = el({
			mode: "visible",
			children: a.children
		}, s), o = Li(o, s, c, null), o.flags |= 2, a.return = t, o.return = t, a.sibling = o, t.child = a, uo(t, e.child, null, c), a = t.child, a.memoizedState = Xc(c), a.childLanes = Zc(e, r, c), t.memoizedState = Yc, zc(null, a)) : (Fo(), t.child = e.child, t.flags |= 128, null);
		if (Mo(t), sm(o)) {
			if (r = o.nextSibling && o.nextSibling.dataset, r) var l = r.dgst;
			return r = l, r !== "" && (a = Error(i(419)), a.stack = "", a.digest = r, pa({
				value: a,
				source: null,
				stack: null
			})), tl(e, t, c);
		}
		if (Nc || xa(e, t, c, !1), r = (c & e.childLanes) !== 0, Nc || r) {
			if (To.current !== null) return tl(e, t, c);
			if (r = q, r !== null && (a = gt(r, c), a !== 0 && a !== s.retryLane)) throw s.retryLane = a, Di(e, a), Pd(r, e, a), Mc;
			return om(o) || Kd(), tl(e, t, c);
		}
		return om(o) ? (t.flags |= 192, t.child = e.child, null) : (e = s.treeContext, B = lm(o.nextSibling), ra = t, V = !0, ia = null, aa = !1, e !== null && na(t, e), t = $c(t, a.children), t.flags |= 0x8001000, t);
	}
	function rl(e, t, n) {
		e.lanes |= t;
		var r = e.alternate;
		r !== null && (r.lanes |= t), ya(e.return, t, n);
	}
	function il(e) {
		for (var t = null; e !== null;) {
			var n = e.alternate;
			n !== null && Bo(n) === null && (t = e), e = e.sibling;
		}
		return t;
	}
	function al(e, t, n, r, i, a) {
		var o = e.memoizedState;
		o === null ? e.memoizedState = {
			isBackwards: t,
			rendering: null,
			renderingStartTime: 0,
			last: r,
			tail: n,
			tailMode: i,
			treeForkCount: a
		} : (o.isBackwards = t, o.rendering = null, o.renderingStartTime = 0, o.last = r, o.tail = n, o.tailMode = i, o.treeForkCount = a);
	}
	function ol(e) {
		var t = e.child;
		for (e.child = null; t !== null;) {
			var n = t.sibling;
			t.sibling = e.child, e.child = t, t = n;
		}
	}
	function sl(e, t, n) {
		var r = t.pendingProps, i = r.revealOrder, a = r.tail;
		r = r.children;
		var o = Lo.current;
		if (t.flags & 128) return Ro(t, o), null;
		var s = !!(o & 2);
		if (s ? (o = o & 1 | 2, t.flags |= 128) : o &= 1, Ro(t, o), i === "backwards" && e !== null ? (ol(e), Pc(e, t, r, n), ol(e)) : Pc(e, t, r, n), r = V ? Ki : 0, !s && e !== null && e.flags & 128) e: for (e = t.child; e !== null;) {
			if (e.tag === 13) e.memoizedState !== null && rl(e, n, t);
			else if (e.tag === 19) rl(e, n, t);
			else if (e.child !== null) {
				e.child.return = e, e = e.child;
				continue;
			}
			if (e === t) break;
			for (; e.sibling === null;) {
				if (e.return === null || e.return === t) break e;
				e = e.return;
			}
			e.sibling.return = e.return, e = e.sibling;
		}
		switch (i) {
			case "backwards":
				n = il(t.child), n === null ? (i = t.child, t.child = null) : (i = n.sibling, n.sibling = null, ol(t)), al(t, !0, i, null, a, r);
				break;
			case "unstable_legacy-backwards":
				for (n = null, i = t.child, t.child = null; i !== null;) {
					if (e = i.alternate, e !== null && Bo(e) === null) {
						t.child = i;
						break;
					}
					e = i.sibling, i.sibling = n, n = i, i = e;
				}
				al(t, !0, n, null, a, r);
				break;
			case "together":
				al(t, !1, null, null, void 0, r);
				break;
			case "independent":
				t.memoizedState = null;
				break;
			default: n = il(t.child), n === null ? (i = t.child, t.child = null) : (i = n.sibling, n.sibling = null), al(t, !1, i, n, a, r);
		}
		return t.child;
	}
	function cl(e, t, n) {
		var r = t.pendingProps;
		return _a(t, t.type, r.value), Pc(e, t, r.children, n), t.child;
	}
	function ll(e, t, n) {
		if (e !== null && (t.dependencies = e.dependencies), od |= t.lanes, (n & t.childLanes) === 0) {
			if (e !== null) {
				if (xa(e, t, n, !1), (n & t.childLanes) === 0) return null;
			} else return null;
		}
		if (e !== null && t.child !== e.child) throw Error(i(153));
		if (t.child !== null) {
			for (e = t.child, n = Pi(e, e.pendingProps), t.child = n, n.return = t; e.sibling !== null;) e = e.sibling, n = n.sibling = Pi(e, e.pendingProps), n.return = t;
			n.sibling = null;
		}
		return t.child;
	}
	function ul(e, t) {
		return (e.lanes & t) !== 0 || (e = e.dependencies, !!(e !== null && Sa(e)));
	}
	function dl(e, t, n) {
		switch (t.tag) {
			case 3:
				Te(t, t.stateNode.containerInfo), _a(t, Aa, e.memoizedState.cache), da();
				break;
			case 27:
			case 5:
				De(t);
				break;
			case 4:
				Te(t, t.stateNode.containerInfo);
				break;
			case 10:
				_a(t, t.type, t.memoizedProps.value);
				break;
			case 31:
				if (t.memoizedState !== null) return t.flags |= 128, No(t), null;
				break;
			case 13:
				var r = t.memoizedState;
				if (r !== null) {
					if (r.dehydrated !== null) return Mo(t), t.flags |= 128, null;
					r = xa(e, t, n, !1);
					var i = t.child.childLanes;
					return r || (n & i) !== 0 ? Qc(e, t, n) : (Mo(t), e = ll(e, t, n), e === null ? null : e.sibling);
				}
				Mo(t);
				break;
			case 19:
				if (t.flags & 128) return sl(e, t, n);
				if (i = !!(e.flags & 128), r = (n & t.childLanes) !== 0, r ||= (xa(e, t, n, !1), (n & t.childLanes) !== 0), i) {
					if (r) return sl(e, t, n);
					t.flags |= 128;
				}
				if (i = t.memoizedState, i !== null && (i.rendering = null, i.tail = null, i.lastEffect = null), Ro(t, Lo.current), r) break;
				return null;
			case 22: return t.lanes = 0, Rc(e, t, n, t.pendingProps);
			case 24: _a(t, Aa, e.memoizedState.cache);
		}
		return ll(e, t, n);
	}
	function fl(e, t, n) {
		if (e !== null) {
			if (e.memoizedProps !== t.pendingProps) Nc = !0;
			else {
				if (!ul(e, n) && !(t.flags & 128)) return Nc = !1, dl(e, t, n);
				Nc = !!(e.flags & 131072);
			}
		} else Nc = !1, V && t.flags & 1048576 && $i(t, Ki, t.index);
		switch (t.lanes = 0, t.tag) {
			case 16:
				e: {
					var r = t.pendingProps;
					if (e = eo(t.elementType), t.type = e, typeof e == "function") Ni(e) ? (r = Sc(e, r), t.tag = 1, t = qc(null, t, e, r, n)) : (t.tag = 0, t = Gc(null, t, e, r, n));
					else {
						if (e != null) {
							var a = e.$$typeof;
							if (a === ne) {
								t.tag = 11, t = Fc(null, t, e, r, n);
								break e;
							}
							if (a === ae) {
								t.tag = 14, t = Ic(null, t, e, r, n);
								break e;
							}
							if (a === N) {
								t.tag = 10, t.type = e, t = cl(null, t, n);
								break e;
							}
						}
						throw t = he(e) || e, Error(i(306, t, ""));
					}
				}
				return t;
			case 0: return Gc(e, t, t.type, t.pendingProps, n);
			case 1: return r = t.type, a = Sc(r, t.pendingProps), qc(e, t, r, a, n);
			case 3:
				e: {
					if (Te(t, t.stateNode.containerInfo), e === null) throw Error(i(387));
					r = t.pendingProps;
					var o = t.memoizedState;
					a = o.element, ho(e, t), So(t, r, null, n);
					var s = t.memoizedState;
					if (r = s.cache, _a(t, Aa, r), r !== o.cache && ba(t, [Aa], n, !0), xo(), r = s.element, o.isDehydrated) {
						if (o = {
							element: r,
							isDehydrated: !1,
							cache: s.cache
						}, t.updateQueue.baseState = o, t.memoizedState = o, t.flags & 256) {
							t = Jc(e, t, r, n);
							break e;
						}
						if (r !== a) {
							a = Hi(Error(i(424)), t), pa(a), t = Jc(e, t, r, n);
							break e;
						}
						for (e = t.stateNode.containerInfo, e = e.nodeType === 9 ? e.body : e.nodeName === "HTML" ? e.ownerDocument.body : e, B = lm(e.firstChild), ra = t, V = !0, ia = null, aa = !0, n = fo(t, null, r, n), t.child = n; n;) n.flags = n.flags & -3 | 0x8001000, n = n.sibling;
					} else {
						if (da(), r === a) {
							t = ll(e, t, n);
							break e;
						}
						Pc(e, t, r, n);
					}
					t = t.child;
				}
				return t;
			case 26: return Wc(e, t), e === null ? (n = Nm(t.type, null, t.pendingProps, null)) ? t.memoizedState = n : V || (t.stateNode = fp(t.type, t.pendingProps, Ce.current, t)) : t.memoizedState = Nm(t.type, e.memoizedProps, t.pendingProps, e.memoizedState), null;
			case 27: return De(t), e === null && V && (r = t.stateNode = hm(t.type, t.pendingProps, Ce.current), ra = t, aa = !0, a = B, Sp(t.type) ? (um = a, B = lm(r.firstChild)) : B = a), Pc(e, t, t.pendingProps.children, n), Wc(e, t), e === null && (t.flags |= 4194304), t.child;
			case 5: return e === null && V && ((a = r = B) && (r = rm(r, t.type, t.pendingProps, aa), r === null ? a = !1 : (t.stateNode = r, ra = t, B = lm(r.firstChild), aa = !1, a = !0)), a || sa(t)), De(t), a = t.type, o = t.pendingProps, s = e === null ? null : e.memoizedProps, r = o.children, pp(a, o) ? r = null : s !== null && pp(a, s) && (t.flags |= 32), t.memoizedState !== null && (a = Qo(e, t, ts, null, null, n), sh._currentValue = a), Wc(e, t), Pc(e, t, r, n), t.child;
			case 6: return e === null && V && ((e = n = B) && (n = im(n, t.pendingProps, aa), n === null ? e = !1 : (t.stateNode = n, ra = t, B = null, e = !0)), e || sa(t)), null;
			case 13: return Qc(e, t, n);
			case 4: return Te(t, t.stateNode.containerInfo), r = t.pendingProps, e === null ? t.child = uo(t, null, r, n) : Pc(e, t, r, n), t.child;
			case 11: return Fc(e, t, t.type, t.pendingProps, n);
			case 7: return r = t.pendingProps, Wc(e, t), Pc(e, t, r, n), t.child;
			case 8:
			case 12: return Pc(e, t, t.pendingProps.children, n), t.child;
			case 10: return cl(e, t, n);
			case 9: return a = t.type._context, r = t.pendingProps.children, Ca(t), a = wa(a), r = r(a), t.flags |= 1, Pc(e, t, r, n), t.child;
			case 14: return Ic(e, t, t.type, t.pendingProps, n);
			case 15: return Lc(e, t, t.type, t.pendingProps, n);
			case 19: return sl(e, t, n);
			case 31: return Uc(e, t, n);
			case 22: return Rc(e, t, n, t.pendingProps);
			case 24: return Ca(t), r = wa(Aa), e === null ? (a = Ga(), a === null && (a = q, o = ja(), a.pooledCache = o, o.refCount++, o !== null && (a.pooledCacheLanes |= n), a = o), t.memoizedState = {
				parent: r,
				cache: a
			}, mo(t), _a(t, Aa, a)) : ((e.lanes & n) !== 0 && (ho(e, t), So(t, null, null, n), xo()), a = e.memoizedState, o = t.memoizedState, a.parent === r ? (r = o.cache, _a(t, Aa, r), r !== a.cache && ba(t, [Aa], n, !0)) : (a = {
				parent: r,
				cache: r
			}, t.memoizedState = a, t.lanes === 0 && (t.memoizedState = t.updateQueue.baseState = a), _a(t, Aa, r))), Pc(e, t, t.pendingProps.children, n), t.child;
			case 30: return t.stateNode === null && (t.stateNode = {
				autoName: null,
				paired: null,
				clones: null,
				ref: null
			}), r = t.pendingProps, r.name != null && r.name !== "auto" ? t.flags |= e === null ? 18882560 : 18874368 : V && ea(t), e !== null && e.memoizedProps.name !== r.name ? t.flags |= 4194816 : Wc(e, t), Pc(e, t, r.children, n), t.child;
			case 29: throw t.pendingProps;
		}
		throw Error(i(156, t.tag));
	}
	function pl(e) {
		e.flags |= 4;
	}
	function ml(e, t, n, r, i) {
		var a;
		if ((a = !!(e.mode & 32)) && (a = n === null ? Jm(t, r) : Jm(t, r) && (r.src !== n.src || r.srcSet !== n.srcSet)), a) {
			if (e.flags |= 16777216, (i & 335544128) === i) {
				if (e.stateNode.complete) e.flags |= 8192;
				else if (Ud()) e.flags |= 8192;
				else throw to = Za, Ya;
			}
		} else e.flags &= -16777217;
	}
	function hl(e, t) {
		if (t.type !== "stylesheet" || t.state.loading & 4) e.flags &= -16777217;
		else if (e.flags |= 16777216, !Ym(t)) {
			if (Ud()) e.flags |= 8192;
			else throw to = Za, Ya;
		}
	}
	function gl(e, t) {
		t !== null && (e.flags |= 4), e.flags & 16384 && (t = e.tag === 22 ? 536870912 : ut(), e.lanes |= t, ud |= t);
	}
	function _l(e, t) {
		if (!V) switch (e.tailMode) {
			case "visible": break;
			case "collapsed":
				for (var n = e.tail, r = null; n !== null;) n.alternate !== null && (r = n), n = n.sibling;
				r === null ? t || e.tail === null ? e.tail = null : e.tail.sibling = null : r.sibling = null;
				break;
			default:
				for (t = e.tail, n = null; t !== null;) t.alternate !== null && (n = t), t = t.sibling;
				n === null ? e.tail = null : n.sibling = null;
		}
	}
	function W(e) {
		var t = e.alternate !== null && e.alternate.child === e.child, n = 0, r = 0;
		if (t) for (var i = e.child; i !== null;) n |= i.lanes | i.childLanes, r |= i.subtreeFlags & 0x47f00000, r |= i.flags & 0x47f00000, i.return = e, i = i.sibling;
		else for (i = e.child; i !== null;) n |= i.lanes | i.childLanes, r |= i.subtreeFlags, r |= i.flags, i.return = e, i = i.sibling;
		return e.subtreeFlags |= r, e.childLanes = n, t;
	}
	function vl(e, t, n) {
		var r = t.pendingProps;
		switch (ta(t), t.tag) {
			case 16:
			case 15:
			case 0:
			case 11:
			case 7:
			case 8:
			case 12:
			case 9:
			case 14:
			case 1: return W(t), null;
			case 3: return n = t.stateNode, r = null, e !== null && (r = e.memoizedState.cache), t.memoizedState.cache !== r && (t.flags |= 2048), va(Aa), Ee(), n.pendingContext && (n.context = n.pendingContext, n.pendingContext = null), (e === null || e.child === null) && (ua(t) ? pl(t) : e === null || e.memoizedState.isDehydrated && !(t.flags & 256) || (t.flags |= 1024, fa())), W(t), null;
			case 26:
				var a = t.type, o = t.memoizedState;
				return e === null ? (pl(t), o === null ? (W(t), ml(t, a, null, r, n)) : (W(t), hl(t, o))) : o ? o === e.memoizedState ? (W(t), t.flags &= -16777217) : (pl(t), W(t), hl(t, o)) : (e = e.memoizedProps, e !== r && pl(t), W(t), ml(t, a, e, r, n)), null;
			case 27:
				if (Oe(t), n = Ce.current, a = t.type, e !== null && t.stateNode != null) e.memoizedProps !== r && pl(t);
				else {
					if (!r) {
						if (t.stateNode === null) throw Error(i(166));
						return W(t), t.subtreeFlags &= -33554433, null;
					}
					e = xe.current, ua(t) ? ca(t, e) : (e = hm(a, r, n), t.stateNode = e, pl(t));
				}
				return W(t), t.subtreeFlags &= -33554433, null;
			case 5:
				if (Oe(t), a = t.type, e !== null && t.stateNode != null) e.memoizedProps !== r && pl(t);
				else {
					if (!r) {
						if (t.stateNode === null) throw Error(i(166));
						return W(t), t.subtreeFlags &= -33554433, null;
					}
					if (o = xe.current, ua(t)) ca(t, o);
					else {
						var s = lp(Ce.current);
						switch (o) {
							case 1:
								o = s.createElementNS("http://www.w3.org/2000/svg", a);
								break;
							case 2:
								o = s.createElementNS("http://www.w3.org/1998/Math/MathML", a);
								break;
							default: switch (a) {
								case "svg":
									o = s.createElementNS("http://www.w3.org/2000/svg", a);
									break;
								case "math":
									o = s.createElementNS("http://www.w3.org/1998/Math/MathML", a);
									break;
								case "script":
									o = s.createElement("div"), o.innerHTML = "<script><\/script>", o = o.removeChild(o.firstChild);
									break;
								case "select":
									o = typeof r.is == "string" ? s.createElement("select", { is: r.is }) : s.createElement("select"), r.multiple ? o.multiple = !0 : r.size && (o.size = r.size);
									break;
								default: o = typeof r.is == "string" ? s.createElement(a, { is: r.is }) : s.createElement(a);
							}
						}
						o[St] = t, o[Ct] = r;
						e: for (s = t.child; s !== null;) {
							if (s.tag === 5 || s.tag === 6) o.appendChild(s.stateNode);
							else if (s.tag !== 4 && s.tag !== 27 && s.child !== null) {
								s.child.return = s, s = s.child;
								continue;
							}
							if (s === t) break;
							for (; s.sibling === null;) {
								if (s.return === null || s.return === t) break e;
								s = s.return;
							}
							s.sibling.return = s.return, s = s.sibling;
						}
						switch (t.stateNode = o, np(o, a, r), a) {
							case "button":
							case "input":
							case "select":
							case "textarea":
								r = !!r.autoFocus;
								break;
							case "img":
								r = !0;
								break;
							default: r = !1;
						}
						r && pl(t);
					}
				}
				return W(t), t.subtreeFlags &= -33554433, ml(t, t.type, e === null ? null : e.memoizedProps, t.pendingProps, n), null;
			case 6:
				if (e && t.stateNode != null) e.memoizedProps !== r && pl(t);
				else {
					if (typeof r != "string" && t.stateNode === null) throw Error(i(166));
					if (e = Ce.current, ua(t)) {
						if (e = t.stateNode, n = t.memoizedProps, r = null, a = ra, a !== null) switch (a.tag) {
							case 27:
							case 5: r = a.memoizedProps;
						}
						e[St] = t, e = !!(e.nodeValue === n || r !== null && !0 === r.suppressHydrationWarning || ep(e.nodeValue, n)), e || sa(t, !0);
					} else e = lp(e).createTextNode(r), e[St] = t, t.stateNode = e;
				}
				return W(t), null;
			case 31:
				if (n = t.memoizedState, e === null || e.memoizedState !== null) {
					if (r = ua(t), n !== null) {
						if (e === null) {
							if (!r) throw Error(i(318));
							if (e = t.memoizedState, e = e === null ? null : e.dehydrated, !e) throw Error(i(557));
							e[St] = t;
						} else da(), !(t.flags & 128) && (t.memoizedState = null), t.flags |= 4;
						W(t), e = !1;
					} else n = fa(), e !== null && e.memoizedState !== null && (e.memoizedState.hydrationErrors = n), e = !0;
					if (!e) return t.flags & 256 ? (Io(t), t) : (Io(t), null);
					if (t.flags & 128) throw Error(i(558));
				}
				return W(t), null;
			case 13:
				if (r = t.memoizedState, e === null || e.memoizedState !== null && e.memoizedState.dehydrated !== null) {
					if (a = ua(t), r !== null && r.dehydrated !== null) {
						if (e === null) {
							if (!a) throw Error(i(318));
							if (a = t.memoizedState, a = a === null ? null : a.dehydrated, !a) throw Error(i(317));
							a[St] = t;
						} else da(), !(t.flags & 128) && (t.memoizedState = null), t.flags |= 4;
						W(t), a = !1;
					} else a = fa(), e !== null && e.memoizedState !== null && (e.memoizedState.hydrationErrors = a), a = !0;
					if (!a) return t.flags & 256 ? (Io(t), t) : (Io(t), null);
				}
				return Io(t), t.flags & 128 ? (t.lanes = n, t) : (n = r !== null, e = e !== null && e.memoizedState !== null, n && (r = t.child, a = null, r.alternate !== null && r.alternate.memoizedState !== null && r.alternate.memoizedState.cachePool !== null && (a = r.alternate.memoizedState.cachePool.pool), o = null, r.memoizedState !== null && r.memoizedState.cachePool !== null && (o = r.memoizedState.cachePool.pool), o !== a && (r.flags |= 2048)), n !== e && n && (t.child.flags |= 8192), gl(t, t.updateQueue), W(t), null);
			case 4: return Ee(), e === null && Wf(t.stateNode.containerInfo), t.flags |= 67108864, W(t), null;
			case 10: return va(t.type), W(t), null;
			case 19:
				if (zo(t), r = t.memoizedState, r === null) return W(t), null;
				if (a = !!(t.flags & 128), o = r.rendering, o === null) {
					if (a) _l(r, !1);
					else {
						if (ad !== 0 || e !== null && e.flags & 128) for (e = t.child; e !== null;) {
							if (o = Bo(e), o !== null) {
								for (t.flags |= 128, _l(r, !1), e = o.updateQueue, t.updateQueue = e, gl(t, e), t.subtreeFlags = 0, e = n, n = t.child; n !== null;) Fi(n, e), n = n.sibling;
								return Ro(t, Lo.current & 1 | 2), V && Qi(t, r.treeForkCount), t.child;
							}
							e = e.sibling;
						}
						r.tail !== null && Be() > gd && (t.flags |= 128, a = !0, _l(r, !1), t.lanes = 4194304);
					}
				} else {
					if (!a) {
						if (e = Bo(o), e !== null) {
							if (t.flags |= 128, a = !0, e = e.updateQueue, t.updateQueue = e, gl(t, e), _l(r, !0), r.tail === null && r.tailMode !== "collapsed" && r.tailMode !== "visible" && !o.alternate && !V) return W(t), null;
						} else 2 * Be() - r.renderingStartTime > gd && n !== 536870912 && (t.flags |= 128, a = !0, _l(r, !1), t.lanes = 4194304);
					}
					r.isBackwards ? (o.sibling = t.child, t.child = o) : (e = r.last, e === null ? t.child = o : e.sibling = o, r.last = o);
				}
				if (r.tail !== null) {
					e = r.tail;
					e: {
						for (n = e; n !== null;) {
							if (n.alternate !== null) {
								n = !1;
								break e;
							}
							n = n.sibling;
						}
						n = !0;
					}
					return r.rendering = e, r.tail = e.sibling, r.renderingStartTime = Be(), e.sibling = null, o = Lo.current, o = a ? o & 1 | 2 : o & 1, r.tailMode === "visible" || r.tailMode === "collapsed" || !n || V ? Ro(t, o) : (n = o, L(Ao, t), L(Lo, n), jo === null && (jo = t)), V && Qi(t, r.treeForkCount), e;
				}
				return W(t), null;
			case 22:
			case 23: return Io(t), ko(), r = t.memoizedState !== null, e === null ? r && (t.flags |= 8192) : e.memoizedState !== null !== r && (t.flags |= 8192), r ? n & 536870912 && !(t.flags & 128) && (W(t), t.subtreeFlags & 6 && (t.flags |= 8192)) : W(t), n = t.updateQueue, n !== null && gl(t, n.retryQueue), n = null, e !== null && e.memoizedState !== null && e.memoizedState.cachePool !== null && (n = e.memoizedState.cachePool.pool), r = null, t.memoizedState !== null && t.memoizedState.cachePool !== null && (r = t.memoizedState.cachePool.pool), r !== n && (t.flags |= 2048), e !== null && be(Wa), null;
			case 24: return n = null, e !== null && (n = e.memoizedState.cache), t.memoizedState.cache !== n && (t.flags |= 2048), va(Aa), W(t), null;
			case 25: return null;
			case 30: return t.flags |= 33554432, W(t), null;
		}
		throw Error(i(156, t.tag));
	}
	function yl(e, t) {
		switch (ta(t), t.tag) {
			case 1: return e = t.flags, e & 65536 ? (t.flags = e & -65537 | 128, t) : null;
			case 3: return va(Aa), Ee(), e = t.flags, e & 65536 && !(e & 128) ? (t.flags = e & -65537 | 128, t) : null;
			case 26:
			case 27:
			case 5: return Oe(t), null;
			case 31:
				if (t.memoizedState !== null) {
					if (Io(t), t.alternate === null) throw Error(i(340));
					da();
				}
				return e = t.flags, e & 65536 ? (t.flags = e & -65537 | 128, t) : null;
			case 13:
				if (Io(t), e = t.memoizedState, e !== null && e.dehydrated !== null) {
					if (t.alternate === null) throw Error(i(340));
					da();
				}
				return e = t.flags, e & 65536 ? (t.flags = e & -65537 | 128, t) : null;
			case 19: return zo(t), e = t.flags, e & 65536 ? (t.flags = e & -65537 | 128, e = t.memoizedState, e !== null && (e.rendering = null, e.tail = null), t.flags |= 4, t) : null;
			case 4: return Ee(), null;
			case 10: return va(t.type), null;
			case 22:
			case 23: return Io(t), ko(), e !== null && be(Wa), e = t.flags, e & 65536 ? (t.flags = e & -65537 | 128, t) : null;
			case 24: return va(Aa), null;
			default: return null;
		}
	}
	function bl(e, t) {
		switch (ta(t), t.tag) {
			case 3:
				va(Aa), Ee();
				break;
			case 26:
			case 27:
			case 5:
				Oe(t);
				break;
			case 4:
				Ee();
				break;
			case 31:
				t.memoizedState !== null && Io(t);
				break;
			case 13:
				Io(t);
				break;
			case 19:
				zo(t);
				break;
			case 10:
				va(t.type);
				break;
			case 22:
			case 23:
				Io(t), ko(), e !== null && be(Wa);
				break;
			case 24: va(Aa);
		}
	}
	function xl(e, t) {
		try {
			var n = t.updateQueue, r = n === null ? null : n.lastEffect;
			if (r !== null) {
				var i = r.next;
				n = i;
				do {
					if ((n.tag & e) === e) {
						r = void 0;
						var a = n.create, o = n.inst;
						r = a(), o.destroy = r;
					}
					n = n.next;
				} while (n !== i);
			}
		} catch (e) {
			Z(t, t.return, e);
		}
	}
	function Sl(e, t, n) {
		try {
			var r = t.updateQueue, i = r === null ? null : r.lastEffect;
			if (i !== null) {
				var a = i.next;
				r = a;
				do {
					if ((r.tag & e) === e) {
						var o = r.inst, s = o.destroy;
						if (s !== void 0) {
							o.destroy = void 0, i = t;
							var c = n, l = s;
							try {
								l();
							} catch (e) {
								Z(i, c, e);
							}
						}
					}
					r = r.next;
				} while (r !== a);
			}
		} catch (e) {
			Z(t, t.return, e);
		}
	}
	function Cl(e) {
		var t = e.updateQueue;
		if (t !== null) {
			var n = e.stateNode;
			try {
				wo(t, n);
			} catch (t) {
				Z(e, e.return, t);
			}
		}
	}
	function wl(e, t, n) {
		n.props = Sc(e.type, e.memoizedProps), n.state = e.memoizedState;
		try {
			n.componentWillUnmount();
		} catch (n) {
			Z(e, t, n);
		}
	}
	function Tl(e, t) {
		try {
			var n = e.ref;
			if (n !== null) {
				switch (e.tag) {
					case 26:
					case 27:
					case 5:
						var r = e.stateNode;
						break;
					case 30:
						var i = e.stateNode, a = _i(e.memoizedProps, i);
						(i.ref === null || i.ref.name !== a) && (i.ref = Pp(a)), r = i.ref;
						break;
					case 7:
						if (e.stateNode === null) {
							var o = new Fp(e);
							h(e.child, !1, Qp, o, void 0, void 0), e.stateNode = o;
						}
						r = e.stateNode;
						break;
					default: r = e.stateNode;
				}
				typeof n == "function" ? e.refCleanup = n(r) : n.current = r;
			}
		} catch (n) {
			Z(e, t, n);
		}
	}
	function El(e, t) {
		var n = e.ref, r = e.refCleanup;
		if (n !== null) {
			if (typeof r == "function") try {
				r();
			} catch (n) {
				Z(e, t, n);
			} finally {
				e.refCleanup = null, e = e.alternate, e != null && (e.refCleanup = null);
			}
			else if (typeof n == "function") try {
				n(null);
			} catch (n) {
				Z(e, t, n);
			}
			else n.current = null;
		}
	}
	function Dl(e, t) {
		if ((e.tag === 5 || e.tag === 27 || e.tag === 6) && e.alternate === null && t !== null) for (var n = 0; n < t.length; n++) em(e.stateNode, t[n]);
	}
	function Ol(e) {
		for (var t = e.return; t !== null && (jl(t) && em(e.stateNode, t.stateNode), !Al(t));) t = t.return;
	}
	function kl(e) {
		for (var t = e.return; t !== null && (jl(t) && tm(e.stateNode, t.stateNode), !Al(t));) t = t.return;
	}
	function Al(e) {
		return e.tag === 5 || e.tag === 3 || e.tag === 27;
	}
	function jl(e) {
		return e && e.tag === 7 && e.stateNode !== null;
	}
	function Ml(e) {
		var t = e.type, n = e.memoizedProps, r = e.stateNode;
		try {
			switch (t) {
				case "button":
				case "input":
				case "select":
				case "textarea":
					n.autoFocus && r.focus();
					break;
				case "img": n.src ? r.src = n.src : n.srcSet && (r.srcset = n.srcSet);
			}
		} catch (t) {
			Z(e, e.return, t);
		}
	}
	function Nl(e, t, n) {
		try {
			var r = e.stateNode;
			ip(r, e.type, n, t), r[Ct] = t;
		} catch (t) {
			Z(e, e.return, t);
		}
	}
	function Pl(e) {
		return e.tag === 5 || e.tag === 3 || e.tag === 26 || e.tag === 27 && Sp(e.type) || e.tag === 4;
	}
	function Fl(e) {
		e: for (;;) {
			for (; e.sibling === null;) {
				if (e.return === null || Pl(e.return)) return null;
				e = e.return;
			}
			for (e.sibling.return = e.return, e = e.sibling; e.tag !== 5 && e.tag !== 6 && e.tag !== 18;) {
				if (e.tag === 27 && Sp(e.type) || e.flags & 2 || e.child === null || e.tag === 4) continue e;
				e.child.return = e, e = e.child;
			}
			if (!(e.flags & 2)) return e.stateNode;
		}
	}
	function Il(e, t, n, r) {
		var i = e.tag;
		if (i === 5 || i === 6) i = e.stateNode, t ? (n.nodeType === 9 ? n.body : n.nodeName === "HTML" ? n.ownerDocument.body : n).insertBefore(i, t) : (t = n.nodeType === 9 ? n.body : n.nodeName === "HTML" ? n.ownerDocument.body : n, t.appendChild(i), n = n._reactRootContainer, n != null || t.onclick !== null || (t.onclick = vn)), Dl(e, r), z = !0;
		else if (i !== 4 && (i === 27 && (Dl(e, r), r = null, Sp(e.type) && (n = e.stateNode, t = null)), e = e.child, e !== null)) for (Il(e, t, n, r), e = e.sibling; e !== null;) Il(e, t, n, r), e = e.sibling;
	}
	function Ll(e, t, n, r) {
		var i = e.tag;
		if (i === 5 || i === 6) i = e.stateNode, t ? n.insertBefore(i, t) : n.appendChild(i), Dl(e, r), z = !0;
		else if (i !== 4 && (i === 27 && (Dl(e, r), r = null, Sp(e.type) && (n = e.stateNode)), e = e.child, e !== null)) for (Ll(e, t, n, r), e = e.sibling; e !== null;) Ll(e, t, n, r), e = e.sibling;
	}
	function Rl(e) {
		var t = e.stateNode, n = e.memoizedProps;
		try {
			for (var r = e.type, i = t.attributes; i.length;) t.removeAttributeNode(i[0]);
			np(t, r, n), t[St] = e, t[Ct] = n;
		} catch (t) {
			Z(e, e.return, t);
		}
	}
	var zl = !1, Bl = null;
	function Vl(e) {
		(e.tag === 30 || e.subtreeFlags & 33554432) && (zl = !0);
	}
	var Hl = null;
	function Ul() {
		var e = Hl;
		return Hl = null, e;
	}
	var Wl = 0;
	function Gl(e, t, n, r, i) {
		return Wl = 0, Kl(e.child, t, n, r, i);
	}
	function Kl(e, t, n, r, i) {
		for (var a = !1; e !== null;) {
			if (e.tag === 5) {
				var o = e.stateNode;
				if (r !== null) {
					var s = Op(o);
					r.push(s), s.view && (a = !0);
				} else a || Op(o).view && (a = !0);
				zl = !0, Tp(o, Wl === 0 ? t : t + "_" + Wl, n), Wl++;
			} else e.tag === 22 && e.memoizedState !== null || e.tag === 30 && i || Kl(e.child, t, n, r, i) && (a = !0);
			e = e.sibling;
		}
		return a;
	}
	function ql(e, t) {
		for (; e !== null;) e.tag === 5 ? Ep(e.stateNode, e.memoizedProps) : e.tag === 22 && e.memoizedState !== null || e.tag === 30 && t || ql(e.child, t), e = e.sibling;
	}
	function Jl(e) {
		if (e.subtreeFlags & 18874368) for (e = e.child; e !== null;) {
			if ((e.tag !== 22 || e.memoizedState === null) && (Jl(e), e.tag === 30 && e.flags & 18874368 && e.stateNode.paired)) {
				var t = e.memoizedProps;
				if (t.name == null || t.name === "auto") throw Error(i(544));
				var n = t.name;
				t = yi(t.default, t.share), t !== "none" && (Gl(e, n, t, null, !1) || ql(e.child, !1));
			}
			e = e.sibling;
		}
	}
	function Yl(e, t) {
		if (e.tag === 30) {
			var n = e.stateNode, r = e.memoizedProps, i = _i(r, n), a = yi(r.default, n.paired ? r.share : r.enter);
			a === "none" ? Jl(e) : Gl(e, i, a, null, !1) ? (Jl(e), n.paired || t || Nd(e, r.onEnter)) : ql(e.child, !1);
		} else if (e.subtreeFlags & 33554432) for (e = e.child; e !== null;) Yl(e, t), e = e.sibling;
		else Jl(e);
	}
	function Xl(e) {
		if (Bl !== null && Bl.size !== 0) {
			var t = Bl;
			if (e.subtreeFlags & 18874368) for (e = e.child; e !== null;) {
				if (e.tag !== 22 || e.memoizedState === null) {
					if (e.tag === 30 && e.flags & 18874368) {
						var n = e.memoizedProps, r = n.name;
						if (r != null && r !== "auto") {
							var i = t.get(r);
							if (i !== void 0) {
								var a = yi(n.default, n.share);
								if (a !== "none" && (Gl(e, r, a, null, !1) ? (a = e.stateNode, i.paired = a, a.paired = i, Nd(e, n.onShare)) : ql(e.child, !1)), t.delete(r), t.size === 0) break;
							}
						}
					}
					Xl(e);
				}
				e = e.sibling;
			}
		}
	}
	function Zl(e) {
		if (e.tag === 30) {
			var t = e.memoizedProps, n = _i(t, e.stateNode), r = Bl === null ? void 0 : Bl.get(n), i = yi(t.default, r === void 0 ? t.exit : t.share);
			i !== "none" && (Gl(e, n, i, null, !1) ? r === void 0 ? Nd(e, t.onExit) : (i = e.stateNode, r.paired = i, i.paired = r, Bl.delete(n), Nd(e, t.onShare)) : ql(e.child, !1)), Bl !== null && Xl(e);
		} else if (e.subtreeFlags & 33554432) for (e = e.child; e !== null;) Zl(e), e = e.sibling;
		else Bl !== null && Xl(e);
	}
	function Ql(e) {
		for (e = e.child; e !== null;) {
			if (e.tag === 30) {
				var t = e.memoizedProps, n = _i(t, e.stateNode);
				t = yi(t.default, t.update), e.flags &= -5, t !== "none" && Gl(e, n, t, e.memoizedState = [], !1);
			} else e.subtreeFlags & 33554432 && Ql(e);
			e = e.sibling;
		}
	}
	function $l(e) {
		if (e.subtreeFlags & 18874368) for (e = e.child; e !== null;) {
			if (e.tag !== 22 || e.memoizedState === null) {
				if (e.tag === 30 && e.flags & 18874368) {
					var t = e.stateNode;
					t.paired !== null && (t.paired = null, ql(e.child, !1));
				}
				$l(e);
			}
			e = e.sibling;
		}
	}
	function eu(e) {
		if (e.tag === 30) e.stateNode.paired = null, ql(e.child, !1), $l(e);
		else if (e.subtreeFlags & 33554432) for (e = e.child; e !== null;) eu(e), e = e.sibling;
		else $l(e);
	}
	function tu(e) {
		for (e = e.child; e !== null;) e.tag === 30 ? ql(e.child, !1) : e.subtreeFlags & 33554432 && tu(e), e = e.sibling;
	}
	function nu(e, t, n, r, i, a, o) {
		for (var s = !1; t !== null;) {
			if (t.tag === 5) {
				var c = t.stateNode;
				if (a !== null && Wl < a.length) {
					var l = a[Wl], u = Op(c);
					(l.view || u.view) && (s = !0);
					var d;
					if (d = !(e.flags & 4)) {
						if (u.clip) d = !0;
						else {
							d = l.rect;
							var f = u.rect;
							d = d.y !== f.y || d.x !== f.x || d.height !== f.height || d.width !== f.width;
						}
					}
					d && (e.flags |= 4), u.abs ? u = !l.abs : (l = l.rect, u = u.rect, u = l.height !== u.height || l.width !== u.width), u && (e.flags |= 32);
				} else e.flags |= 32;
				e.flags & 4 && Tp(c, Wl === 0 ? n : n + "_" + Wl, i), s && e.flags & 4 || (Hl === null && (Hl = []), Hl.push(c, Wl === 0 ? r : r + "_" + Wl, t.memoizedProps)), Wl++;
			} else (t.tag !== 22 || t.memoizedState === null) && (t.tag === 30 && o ? e.flags |= t.flags & 32 : nu(e, t.child, n, r, i, a, o) && (s = !0));
			t = t.sibling;
		}
		return s;
	}
	function ru(e, t) {
		for (e = e.child; e !== null;) {
			if (e.tag === 30) {
				var n = e.memoizedProps, r = e.stateNode, i = _i(n, r), a = yi(n.default, n.update);
				if (t) {
					r = r.clones;
					var o = r === null ? null : r.map(kp);
				} else o = e.memoizedState, e.memoizedState = null;
				r = e;
				var s = e.child;
				Wl = 0, i = nu(r, s, i, i, a, o, !1), e.flags & 4 && i && (t || Nd(e, n.onUpdate));
			} else e.subtreeFlags & 33554432 && ru(e, t);
			e = e.sibling;
		}
	}
	var iu = !1, G = !1, au = !1, ou = !1, su = typeof WeakSet == "function" ? WeakSet : Set, cu = null, lu = !1, uu = !1, du = !1, fu = !1;
	function pu(e, t, n) {
		if (e = e.containerInfo, sp = gh, e = qr(e), Jr(e)) {
			if ("selectionStart" in e) var r = {
				start: e.selectionStart,
				end: e.selectionEnd
			};
			else e: {
				r = (r = e.ownerDocument) && r.defaultView || window;
				var i = r.getSelection && r.getSelection();
				if (i && i.rangeCount !== 0) {
					r = i.anchorNode;
					var a = i.anchorOffset, o = i.focusNode;
					i = i.focusOffset;
					try {
						r.nodeType, o.nodeType;
					} catch {
						r = null;
						break e;
					}
					var s = 0, c = -1, l = -1, u = 0, d = 0, f = e, p = null;
					t: for (;;) {
						for (var m; f !== r || a !== 0 && f.nodeType !== 3 || (c = s + a), f !== o || i !== 0 && f.nodeType !== 3 || (l = s + i), f.nodeType === 3 && (s += f.nodeValue.length), (m = f.firstChild) !== null;) p = f, f = m;
						for (;;) {
							if (f === e) break t;
							if (p === r && ++u === a && (c = s), p === o && ++d === i && (l = s), (m = f.nextSibling) !== null) break;
							f = p, p = f.parentNode;
						}
						f = m;
					}
					r = c === -1 || l === -1 ? null : {
						start: c,
						end: l
					};
				} else r = null;
			}
			r ||= {
				start: 0,
				end: 0
			};
		} else r = null;
		for (cp = {
			focusedElem: e,
			selectionRange: r
		}, gh = !1, n = (n & 335544064) === n, cu = t, t = n ? 9270 : 1024; cu !== null;) {
			if (e = cu, n && (r = e.deletions, r !== null)) for (a = 0; a < r.length; a++) n && Zl(r[a]);
			if (e.alternate === null && e.flags & 2) n && Vl(e), mu(n);
			else {
				if (e.tag === 22) {
					if (r = e.alternate, e.memoizedState !== null) {
						r !== null && r.memoizedState === null && n && Zl(r), mu(n);
						continue;
					}
					if (r !== null && r.memoizedState !== null) {
						n && Vl(e), mu(n);
						continue;
					}
				}
				r = e.child, (e.subtreeFlags & t) !== 0 && r !== null ? (r.return = e, cu = r) : (n && Ql(e), mu(n));
			}
		}
		Bl = null;
	}
	function mu(e) {
		for (; cu !== null;) {
			var t = cu, n = e, r = t.alternate, a = t.flags;
			switch (t.tag) {
				case 0:
				case 11:
				case 15: break;
				case 1:
					if (a & 1024 && r !== null) {
						n = void 0, a = r.memoizedProps, r = r.memoizedState;
						var o = t.stateNode;
						try {
							var s = Sc(t.type, a);
							n = o.getSnapshotBeforeUpdate(s, r), o.__reactInternalSnapshotBeforeUpdate = n;
						} catch (e) {
							Z(t, t.return, e);
						}
					}
					break;
				case 3:
					if (a & 1024) {
						if (r = t.stateNode.containerInfo, n = r.nodeType, n === 9) nm(r);
						else if (n === 1) switch (r.nodeName) {
							case "HEAD":
							case "HTML":
							case "BODY":
								nm(r);
								break;
							default: r.textContent = "";
						}
					}
					break;
				case 5:
				case 26:
				case 27:
				case 6:
				case 4:
				case 17: break;
				case 30:
					n && r !== null && (n = _i(r.memoizedProps, r.stateNode), a = t.memoizedProps, a = yi(a.default, a.update), a !== "none" && Gl(r, n, a, r.memoizedState = [], !0));
					break;
				default: if (a & 1024) throw Error(i(163));
			}
			if (r = t.sibling, r !== null) {
				r.return = t.return, cu = r;
				break;
			}
			cu = t.return;
		}
	}
	function hu(e, t, n) {
		var r = n.flags;
		switch (n.tag) {
			case 0:
			case 11:
			case 15:
				Fu(e, n), r & 4 && xl(5, n);
				break;
			case 1:
				if (Fu(e, n), r & 4) {
					if (e = n.stateNode, t === null) try {
						e.componentDidMount();
					} catch (e) {
						Z(n, n.return, e);
					}
					else {
						var i = Sc(n.type, t.memoizedProps);
						t = t.memoizedState;
						try {
							e.componentDidUpdate(i, t, e.__reactInternalSnapshotBeforeUpdate);
						} catch (e) {
							Z(n, n.return, e);
						}
					}
				}
				r & 64 && Cl(n), r & 512 && Tl(n, n.return);
				break;
			case 3:
				if (Fu(e, n), r & 64 && (e = n.updateQueue, e !== null)) {
					if (t = null, n.child !== null) switch (n.child.tag) {
						case 27:
						case 5:
						case 1: t = n.child.stateNode;
					}
					try {
						wo(e, t);
					} catch (e) {
						Z(n, n.return, e);
					}
				}
				break;
			case 27: t === null && r & 4 && Rl(n);
			case 26:
			case 5:
				Fu(e, n), t === null && r & 4 && Ml(n), r & 512 && Tl(n, n.return);
				break;
			case 12:
				Fu(e, n);
				break;
			case 31:
				Fu(e, n), r & 4 && wu(e, n);
				break;
			case 13:
				Fu(e, n), r & 4 && Tu(e, n), r & 64 && (e = n.memoizedState, e !== null && (e = e.dehydrated, e !== null && (n = _f.bind(null, n), cm(e, n))));
				break;
			case 22:
				if (r = n.memoizedState !== null || iu, !r) {
					var a = t !== null && t.memoizedState !== null || G;
					t = iu, i = G, iu = r, (G = a) && !i ? (r = 2, n.subtreeFlags & 8772 && (r |= 1), Lu(e, n, r)) : Fu(e, n), iu = t, G = i;
				}
				break;
			case 30:
				Fu(e, n), r & 512 && Tl(n, n.return);
				break;
			case 7: r & 512 && Tl(n, n.return);
			default: Fu(e, n);
		}
	}
	function gu(e, t) {
		for (e = e.child; e !== null;) _u(e, t), e = e.sibling;
	}
	function _u(e, t) {
		switch (e.tag) {
			case 5:
			case 26:
				try {
					var n = e.stateNode;
					if (t) {
						var r = n.style;
						typeof r.setProperty == "function" ? r.setProperty("display", "none", "important") : r.display = "none";
					} else {
						var i = e.stateNode, a = e.memoizedProps.style, o = a != null && a.hasOwnProperty("display") ? a.display : null;
						i.style.display = o == null || typeof o == "boolean" ? "" : ("" + o).trim();
					}
				} catch (t) {
					Z(e, e.return, t);
				}
				vu(e, t);
				break;
			case 6:
				try {
					e.stateNode.nodeValue = t ? "" : e.memoizedProps, z = !0;
				} catch (t) {
					Z(e, e.return, t);
				}
				break;
			case 18:
				try {
					var s = e.stateNode;
					t ? wp(s, !0) : wp(e.stateNode, !1);
				} catch (t) {
					Z(e, e.return, t);
				}
				break;
			case 22:
			case 23:
				e.memoizedState === null && gu(e, t);
				break;
			default: gu(e, t);
		}
	}
	function vu(e, t) {
		if (e.subtreeFlags & 67108864) for (e = e.child; e !== null;) {
			e: {
				var n = e, r = t;
				switch (n.tag) {
					case 4:
						_u(n, r);
						break e;
					case 22:
						n.memoizedState === null && vu(n, r);
						break e;
					default: vu(n, r);
				}
			}
			e = e.sibling;
		}
	}
	function yu(e) {
		var t = e.alternate;
		t !== null && (e.alternate = null, yu(t)), e.child = null, e.deletions = null, e.sibling = null, e.tag === 5 && (t = e.stateNode, t !== null && jt(t)), e.stateNode = null, e.return = null, e.dependencies = null, e.memoizedProps = null, e.memoizedState = null, e.pendingProps = null, e.stateNode = null, e.updateQueue = null;
	}
	var bu = null, xu = !1;
	function Su(e, t, n) {
		for (n = n.child; n !== null;) Cu(e, t, n), n = n.sibling;
	}
	function Cu(e, t, n) {
		if (Xe && typeof Xe.onCommitFiberUnmount == "function") try {
			Xe.onCommitFiberUnmount(Ye, n);
		} catch {}
		switch (n.tag) {
			case 26:
				G || El(n, t), Su(e, t, n), n.memoizedState ? n.memoizedState.count-- : n.stateNode && !G && (n = n.stateNode, n.parentNode.removeChild(n));
				break;
			case 27:
				G || El(n, t), kl(n);
				var r = bu, i = xu;
				Sp(n.type) && (bu = n.stateNode, xu = !1), Su(e, t, n), gm(n.stateNode, n.type, n.memoizedProps), bu = r, xu = i;
				break;
			case 5: G || El(n, t), kl(n);
			case 6:
				if (n.tag === 6 && kl(n), r = bu, i = xu, bu = null, Su(e, t, n), bu = r, xu = i, bu !== null) {
					if (xu) try {
						(bu.nodeType === 9 ? bu.body : bu.nodeName === "HTML" ? bu.ownerDocument.body : bu).removeChild(n.stateNode), z = !0;
					} catch (e) {
						Z(n, t, e);
					}
					else try {
						bu.removeChild(n.stateNode), z = !0;
					} catch (e) {
						Z(n, t, e);
					}
				}
				break;
			case 18:
				bu !== null && (xu ? (e = bu, Cp(e.nodeType === 9 ? e.body : e.nodeName === "HTML" ? e.ownerDocument.body : e, n.stateNode), Hh(e)) : Cp(bu, n.stateNode));
				break;
			case 4:
				r = bu, i = xu, bu = n.stateNode.containerInfo, xu = !0, Su(e, t, n), bu = r, xu = i;
				break;
			case 0:
			case 11:
			case 14:
			case 15:
				Sl(2, n, t), G || Sl(4, n, t), Su(e, t, n);
				break;
			case 1:
				G || (El(n, t), r = n.stateNode, typeof r.componentWillUnmount == "function" && wl(n, t, r)), Su(e, t, n);
				break;
			case 21:
				Su(e, t, n);
				break;
			case 22:
				G = (r = G) || n.memoizedState !== null, Su(e, t, n), G = r;
				break;
			case 30:
				El(n, t), Su(e, t, n);
				break;
			case 7:
				G || El(n, t), Su(e, t, n);
				break;
			default: Su(e, t, n);
		}
	}
	function wu(e, t) {
		if (t.memoizedState === null && (e = t.alternate, e !== null && (e = e.memoizedState, e !== null))) {
			e = e.dehydrated;
			try {
				Hh(e);
			} catch (e) {
				Z(t, t.return, e);
			}
		}
	}
	function Tu(e, t) {
		if (t.memoizedState === null && (e = t.alternate, e !== null && (e = e.memoizedState, e !== null && (e = e.dehydrated, e !== null)))) try {
			Hh(e);
		} catch (e) {
			Z(t, t.return, e);
		}
	}
	function Eu(e) {
		switch (e.tag) {
			case 31:
			case 13:
			case 19:
				var t = e.stateNode;
				return t === null && (t = e.stateNode = new su()), t;
			case 22: return e = e.stateNode, t = e._retryCache, t === null && (t = e._retryCache = new su()), t;
			default: throw Error(i(435, e.tag));
		}
	}
	function Du(e, t) {
		var n = Eu(e);
		t.forEach(function(t) {
			if (!n.has(t)) {
				n.add(t);
				var r = vf.bind(null, e, t);
				t.then(r, r);
			}
		});
	}
	function Ou(e, t, n) {
		var r = t.deletions;
		if (r !== null) for (var a = 0; a < r.length; a++) {
			var o = r[a], s = e, c = t, l = c;
			e: for (; l !== null;) {
				switch (l.tag) {
					case 27:
						if (Sp(l.type)) {
							bu = l.stateNode, xu = !1;
							break e;
						}
						break;
					case 5:
						bu = l.stateNode, xu = !1;
						break e;
					case 3:
					case 4:
						bu = l.stateNode.containerInfo, xu = !0;
						break e;
				}
				l = l.return;
			}
			if (bu === null) throw Error(i(160));
			Cu(s, c, o), bu = null, xu = !1, s = o.alternate, s !== null && (s.return = null), o.return = null;
		}
		if (t.subtreeFlags & 13886) for (t = t.child; t !== null;) Au(t, e, n), t = t.sibling;
	}
	var ku = null;
	function Au(e, t, n) {
		var r = e.alternate, a = e.flags;
		switch (e.tag) {
			case 0:
			case 11:
			case 14:
			case 15:
				if (a & 4 && (r = e.updateQueue, r = r === null ? null : r.events, r !== null)) for (var o = 0; o < r.length; o++) {
					var s = r[o];
					s.ref.impl = s.nextImpl;
				}
				Ou(t, e, n), ju(e), a & 4 && (Sl(3, e, e.return), xl(3, e), Sl(5, e, e.return));
				break;
			case 1:
				Ou(t, e, n), ju(e), a & 512 && (G || r === null || El(r, r.return)), a & 64 && iu && (e = e.updateQueue, e !== null && (t = e.callbacks, t !== null && (n = e.shared.hiddenCallbacks, e.shared.hiddenCallbacks = n === null ? t : n.concat(t))));
				break;
			case 26:
				if (o = ku, Ou(t, e, n), ju(e), a & 512 && (G || r === null || El(r, r.return)), a & 4) {
					if (a = r === null ? null : r.memoizedState, n = e.memoizedState, r === null) {
						if (n === null) {
							if (e.stateNode === null) {
								if (iu) e.stateNode = fp(e.type, e.memoizedProps, t.containerInfo, e);
								else {
									e: {
										t = e.type, n = e.memoizedProps, a = o.ownerDocument || o;
										t: switch (t) {
											case "title":
												r = a.getElementsByTagName("title")[0], (!r || r[kt] || r[St] || r.namespaceURI === "http://www.w3.org/2000/svg" || r.hasAttribute("itemprop")) && (r = a.createElement(t), a.head.insertBefore(r, a.querySelector("head > title"))), np(r, t, n), r[St] = e, It(r), t = r;
												break e;
											case "link":
												if (o = Gm("link", "href", a).get(t + (n.href || ""))) {
													for (s = 0; s < o.length; s++) if (r = o[s], r.getAttribute("href") === (n.href == null || n.href === "" ? null : n.href) && r.getAttribute("rel") === (n.rel == null ? null : n.rel) && r.getAttribute("title") === (n.title == null ? null : n.title) && r.getAttribute("crossorigin") === (n.crossOrigin == null ? null : n.crossOrigin)) {
														o.splice(s, 1);
														break t;
													}
												}
												r = a.createElement(t), np(r, t, n), a.head.appendChild(r);
												break;
											case "meta":
												if (o = Gm("meta", "content", a).get(t + (n.content || ""))) {
													for (s = 0; s < o.length; s++) if (r = o[s], r.getAttribute("content") === (n.content == null ? null : "" + n.content) && r.getAttribute("name") === (n.name == null ? null : n.name) && r.getAttribute("property") === (n.property == null ? null : n.property) && r.getAttribute("http-equiv") === (n.httpEquiv == null ? null : n.httpEquiv) && r.getAttribute("charset") === (n.charSet == null ? null : n.charSet)) {
														o.splice(s, 1);
														break t;
													}
												}
												r = a.createElement(t), np(r, t, n), a.head.appendChild(r);
												break;
											default: throw Error(i(468, t));
										}
										r[St] = e, It(r), t = r;
									}
									e.stateNode = t;
								}
							} else iu || Km(o, e.type, e.stateNode);
						} else e.stateNode = Bm(o, n, e.memoizedProps);
					} else a === n ? n === null && e.stateNode !== null && Nl(e, e.memoizedProps, r.memoizedProps) : (a === null ? (t = r.stateNode, t === null || G || t.parentNode.removeChild(t)) : a.count--, n === null ? iu || Km(o, e.type, e.stateNode) : Bm(o, n, e.memoizedProps));
				}
				break;
			case 27:
				Ou(t, e, n), ju(e), a & 512 && (G || r === null || El(r, r.return)), r !== null && a & 4 && Nl(e, e.memoizedProps, r.memoizedProps);
				break;
			case 5:
				if (o = au, au = !1, Ou(t, e, n), au = o, ju(e), a & 512 && (G || r === null || El(r, r.return)), e.flags & 32) {
					t = e.stateNode;
					try {
						un(t, ""), z = !0;
					} catch (t) {
						Z(e, e.return, t);
					}
				}
				a & 4 && e.stateNode != null && (t = e.memoizedProps, Nl(e, t, r === null ? t : r.memoizedProps)), a & 1024 && (ou = !0);
				break;
			case 6:
				if (Ou(t, e, n), ju(e), a & 4) {
					if (e.stateNode === null) throw Error(i(162));
					t = e.memoizedProps, n = e.stateNode;
					try {
						n.nodeValue = t, z = !0;
					} catch (t) {
						Z(e, e.return, t);
					}
				}
				break;
			case 3:
				if (z = !1, Wm = null, o = ku, ku = bm(t.containerInfo), Ou(t, e, n), ku = o, ju(e), a & 4 && r !== null && r.memoizedState.isDehydrated) try {
					Hh(t.containerInfo);
				} catch (t) {
					Z(e, e.return, t);
				}
				ou && (ou = !1, Mu(e)), z = !1;
				break;
			case 4:
				a = au, au = iu, r = Kt(), o = ku, ku = bm(e.stateNode.containerInfo), Ou(t, e, n), ju(e), ku = o, z && uu && (du = !0), z = r, au = a;
				break;
			case 12:
				Ou(t, e, n), ju(e);
				break;
			case 31:
				Ou(t, e, n), ju(e), a & 4 && (t = e.updateQueue, t !== null && (e.updateQueue = null, Du(e, t)));
				break;
			case 13:
				Ou(t, e, n), ju(e), e.child.flags & 8192 && e.memoizedState !== null != (r !== null && r.memoizedState !== null) && (md = Be()), a & 4 && (t = e.updateQueue, t !== null && (e.updateQueue = null, Du(e, t)));
				break;
			case 22:
				o = e.memoizedState !== null, s = r !== null && r.memoizedState !== null;
				var c = iu, l = G, u = au;
				iu = c || o, au = u || o, G = l || s, Ou(t, e, n), G = l, au = u, iu = c, ju(e), a & 8192 && (t = e.stateNode, t._visibility = o ? t._visibility & -2 : t._visibility | 1, !o || r === null || s || iu || G || (t = s || G, n = iu, r = G, iu = o || iu, G = t, Iu(e, 2), iu = n, G = r), !o && au || gu(e, o)), a & 4 && (t = e.updateQueue, t !== null && (n = t.retryQueue, n !== null && (t.retryQueue = null, Du(e, n))));
				break;
			case 19:
				Ou(t, e, n), ju(e), a & 4 && (t = e.updateQueue, t !== null && (e.updateQueue = null, Du(e, t)));
				break;
			case 30:
				a & 512 && (G || r === null || El(r, r.return)), a = Kt(), o = uu, s = (n & 335544064) === n, c = e.memoizedProps, uu = s && yi(c.default, c.update) !== "none", Ou(t, e, n), ju(e), s && r !== null && z && (e.flags |= 4), uu = o, z = a;
				break;
			case 21: break;
			case 7: a & 512 && (G || r === null || El(r, r.return)), r && r.stateNode !== null && (r.stateNode._fragmentFiber = e);
			default: Ou(t, e, n), ju(e);
		}
	}
	function ju(e) {
		var t = e.flags;
		if (t & 2) {
			try {
				for (var n, r = e.return; r !== null;) {
					if (Pl(r)) {
						n = r;
						break;
					}
					r = r.return;
				}
				r = null;
				for (var a = e.return; a !== null;) {
					if (jl(a)) {
						var o = a.stateNode;
						r === null ? r = [o] : r.push(o);
					}
					if (Al(a)) break;
					a = a.return;
				}
				var s = r;
				if (n == null) throw Error(i(160));
				switch (n.tag) {
					case 27:
						var c = n.stateNode;
						Ll(e, Fl(e), c, s);
						break;
					case 5:
						var l = n.stateNode;
						n.flags & 32 && (un(l, ""), n.flags &= -33), Ll(e, Fl(e), l, s);
						break;
					case 3:
					case 4:
						var u = n.stateNode.containerInfo;
						Il(e, Fl(e), u, s);
						break;
					default: throw Error(i(161));
				}
			} catch (t) {
				Z(e, e.return, t);
			}
			e.flags &= -3;
		}
		t & 4096 && (e.flags &= -4097);
	}
	function Mu(e) {
		if (e.subtreeFlags & 1024) for (e = e.child; e !== null;) {
			var t = e;
			Mu(t), t.tag === 5 && t.flags & 1024 && (t = t.stateNode, gh = !0, t.reset(), gh = !1), e = e.sibling;
		}
	}
	function Nu(e, t) {
		if (t.subtreeFlags & 9270) for (t = t.child; t !== null;) Pu(t, e), t = t.sibling;
		else ru(t, !1);
	}
	function Pu(e, t) {
		var n = e.alternate;
		if (n === null) Yl(e, !1);
		else switch (e.tag) {
			case 3:
				if (fu = lu = !1, Ul(), Nu(t, e), !lu && !du) {
					if (e = Hl, e !== null) for (var r = 0; r < e.length; r += 3) {
						n = e[r];
						var i = e[r + 1];
						Ep(n, e[r + 2]), n = n.ownerDocument.documentElement, n !== null && n.animate({
							opacity: [0, 0],
							pointerEvents: ["none", "none"]
						}, {
							duration: 0,
							fill: "forwards",
							pseudoElement: "::view-transition-group(" + i + ")"
						});
					}
					e = t.containerInfo, e = e.nodeType === 9 ? e.documentElement : e.ownerDocument.documentElement, e !== null && e.style.viewTransitionName === "" && (e.style.viewTransitionName = "none", e.animate({
						opacity: [0, 0],
						pointerEvents: ["none", "none"]
					}, {
						duration: 0,
						fill: "forwards",
						pseudoElement: "::view-transition-group(root)"
					}), e.animate({
						width: [0, 0],
						height: [0, 0]
					}, {
						duration: 0,
						fill: "forwards",
						pseudoElement: "::view-transition"
					})), fu = !0;
				}
				Hl = null;
				break;
			case 5:
				Nu(t, e);
				break;
			case 4:
				r = lu, lu = !1, Nu(t, e), lu && (du = !0), lu = r;
				break;
			case 22:
				e.memoizedState === null && (n.memoizedState === null ? Nu(t, e) : Yl(e, !1));
				break;
			case 30:
				r = lu, i = Ul(), lu = !1, Nu(t, e), lu && (e.flags |= 4);
				var a = e.memoizedProps, o = e.stateNode;
				t = _i(a, o), o = _i(n.memoizedProps, o);
				var s = yi(a.default, a.update);
				s === "none" ? t = !1 : (a = n.memoizedState, n.memoizedState = null, n = e.child, Wl = 0, t = nu(e, n, t, o, s, a, !0), Wl !== (a === null ? 0 : a.length) && (e.flags |= 32)), e.flags & 4 && t ? (Nd(e, e.memoizedProps.onUpdate), Hl = i) : i !== null && (i.push.apply(i, Hl), Hl = i), lu = e.flags & 32 ? !0 : r;
				break;
			default: Nu(t, e);
		}
	}
	function Fu(e, t) {
		if (t.subtreeFlags & 8772) for (t = t.child; t !== null;) hu(e, t.alternate, t), t = t.sibling;
	}
	function Iu(e, t) {
		for (e = e.child; e !== null;) {
			var n = e, r = t;
			switch (n.tag) {
				case 0:
				case 11:
				case 14:
				case 15:
					Sl(4, n, n.return), Iu(n, r);
					break;
				case 1:
					El(n, n.return);
					var i = n.stateNode;
					typeof i.componentWillUnmount == "function" && wl(n, n.return, i), Iu(n, r);
					break;
				case 27: r & 2 && gm(n.stateNode, n.type, n.memoizedProps);
				case 5:
					El(n, n.return), n.tag !== 5 && n.tag !== 27 || kl(n), Iu(n, r);
					break;
				case 6:
					kl(n);
					break;
				case 26:
					El(n, n.return), i = n.stateNode, n.memoizedState !== null || i === null || G || i.parentNode.removeChild(i), Iu(n, r);
					break;
				case 22:
					n.memoizedState === null && Iu(n, r);
					break;
				case 30:
					El(n, n.return), Iu(n, r);
					break;
				case 7: El(n, n.return);
				default: Iu(n, r);
			}
			e = e.sibling;
		}
	}
	function Lu(e, t, n) {
		for (n = t.subtreeFlags & 8772 ? n : n & -2, t = t.child; t !== null;) {
			var r = t.alternate, i = e, a = t, o = a.flags, s = !!(n & 1);
			switch (a.tag) {
				case 0:
				case 11:
				case 15:
					Lu(i, a, n), xl(4, a);
					break;
				case 1:
					if (Lu(i, a, n), r = a, i = r.stateNode, typeof i.componentDidMount == "function") try {
						i.componentDidMount();
					} catch (e) {
						Z(r, r.return, e);
					}
					if (r = a, i = r.updateQueue, i !== null) {
						var c = r.stateNode;
						try {
							var l = i.shared.hiddenCallbacks;
							if (l !== null) for (i.shared.hiddenCallbacks = null, i = 0; i < l.length; i++) Co(l[i], c);
						} catch (e) {
							Z(r, r.return, e);
						}
					}
					s && o & 64 && Cl(a), Tl(a, a.return);
					break;
				case 27: n & 2 && Rl(a);
				case 5:
					a.tag !== 5 && a.tag !== 27 || Ol(a), Lu(i, a, n), s && r === null && o & 4 && Ml(a), Tl(a, a.return);
					break;
				case 6:
					Ol(a);
					break;
				case 26:
					c = a.stateNode, a.memoizedState !== null || c === null || iu || Km(bm(c.ownerDocument), a.type, c), Lu(i, a, n), s && r === null && o & 4 && Ml(a), Tl(a, a.return);
					break;
				case 12:
					Lu(i, a, n);
					break;
				case 31:
					Lu(i, a, n), s && o & 4 && wu(i, a);
					break;
				case 13:
					Lu(i, a, n), s && o & 4 && Tu(i, a);
					break;
				case 22:
					a.memoizedState === null && Lu(i, a, n), Tl(a, a.return);
					break;
				case 30:
					Lu(i, a, n), Tl(a, a.return);
					break;
				case 7: Tl(a, a.return);
				default: Lu(i, a, n);
			}
			t = t.sibling;
		}
	}
	function Ru(e, t) {
		var n = null;
		e !== null && e.memoizedState !== null && e.memoizedState.cachePool !== null && (n = e.memoizedState.cachePool.pool), e = null, t.memoizedState !== null && t.memoizedState.cachePool !== null && (e = t.memoizedState.cachePool.pool), e !== n && (e != null && e.refCount++, n != null && Ma(n));
	}
	function zu(e, t) {
		e = null, t.alternate !== null && (e = t.alternate.memoizedState.cache), t = t.memoizedState.cache, t !== e && (t.refCount++, e != null && Ma(e));
	}
	function Bu(e, t, n, r) {
		var i = (n & 335544064) === n;
		if (t.subtreeFlags & (i ? 10262 : 10256)) for (t = t.child; t !== null;) Vu(e, t, n, r), t = t.sibling;
		else i && tu(t);
	}
	function Vu(e, t, n, r) {
		var i = (n & 335544064) === n;
		i && t.alternate === null && t.return !== null && t.return.alternate !== null && eu(t);
		var a = t.flags;
		switch (t.tag) {
			case 0:
			case 11:
			case 15:
				Bu(e, t, n, r), a & 2048 && xl(9, t);
				break;
			case 1:
				Bu(e, t, n, r);
				break;
			case 3:
				Bu(e, t, n, r), i && fu && (e = e.containerInfo, e = e.nodeType === 9 ? e.body : e.nodeName === "HTML" ? e.ownerDocument.body : e, e.style.viewTransitionName === "root" && (e.style.viewTransitionName = ""), e = e.ownerDocument.documentElement, e !== null && e.style.viewTransitionName === "none" && (e.style.viewTransitionName = "")), a & 2048 && (a = null, t.alternate !== null && (a = t.alternate.memoizedState.cache), t = t.memoizedState.cache, t !== a && (t.refCount++, a != null && Ma(a)));
				break;
			case 12:
				if (a & 2048) {
					Bu(e, t, n, r), a = t.stateNode;
					try {
						var o = t.memoizedProps, s = o.id, c = o.onPostCommit;
						typeof c == "function" && c(s, t.alternate === null ? "mount" : "update", a.passiveEffectDuration, -0);
					} catch (e) {
						Z(t, t.return, e);
					}
				} else Bu(e, t, n, r);
				break;
			case 31:
			case 13:
				Bu(e, t, n, r);
				break;
			case 23: break;
			case 22:
				o = t.stateNode, s = t.alternate, t.memoizedState === null ? (i && s !== null && s.memoizedState !== null && eu(t), o._visibility & 2 ? Bu(e, t, n, r) : (o._visibility |= 2, Hu(e, t, n, r, !!(t.subtreeFlags & 10256) || !1))) : (i && s !== null && s.memoizedState === null && eu(s), o._visibility & 2 ? Bu(e, t, n, r) : Uu(e, t)), a & 2048 && Ru(s, t);
				break;
			case 24:
				Bu(e, t, n, r), a & 2048 && zu(t.alternate, t);
				break;
			case 30:
				i && (a = t.alternate, a !== null && (ql(a.child, !0), ql(t.child, !0))), Bu(e, t, n, r);
				break;
			default: Bu(e, t, n, r);
		}
	}
	function Hu(e, t, n, r, i) {
		for (i &&= !!(t.subtreeFlags & 10256) || !1, t = t.child; t !== null;) {
			var a = e, o = t, s = n, c = r, l = o.flags;
			switch (o.tag) {
				case 0:
				case 11:
				case 15:
					Hu(a, o, s, c, i), xl(8, o);
					break;
				case 23: break;
				case 22:
					var u = o.stateNode;
					o.memoizedState === null ? (u._visibility |= 2, Hu(a, o, s, c, i)) : u._visibility & 2 ? Hu(a, o, s, c, i) : Uu(a, o), i && l & 2048 && Ru(o.alternate, o);
					break;
				case 24:
					Hu(a, o, s, c, i), i && l & 2048 && zu(o.alternate, o);
					break;
				default: Hu(a, o, s, c, i);
			}
			t = t.sibling;
		}
	}
	function Uu(e, t) {
		if (t.subtreeFlags & 10256) for (t = t.child; t !== null;) {
			var n = e, r = t, i = r.flags;
			switch (r.tag) {
				case 22:
					Uu(n, r), i & 2048 && Ru(r.alternate, r);
					break;
				case 24:
					Uu(n, r), i & 2048 && zu(r.alternate, r);
					break;
				default: Uu(n, r);
			}
			t = t.sibling;
		}
	}
	var Wu = 8192;
	function Gu(e, t, n) {
		if (e.subtreeFlags & Wu) for (e = e.child; e !== null;) Ku(e, t, n), e = e.sibling;
	}
	function Ku(e, t, n) {
		switch (e.tag) {
			case 26:
				Gu(e, t, n), e.flags & Wu && (e.memoizedState === null ? (e = e.stateNode, (t & 335544128) === t && Zm(n, e)) : Qm(n, ku, e.memoizedState, e.memoizedProps));
				break;
			case 5:
				Gu(e, t, n), e.flags & Wu && (e = e.stateNode, (t & 335544128) === t && Zm(n, e));
				break;
			case 3:
			case 4:
				var r = ku;
				ku = bm(e.stateNode.containerInfo), Gu(e, t, n), ku = r;
				break;
			case 22:
				e.memoizedState === null && (r = e.alternate, r !== null && r.memoizedState !== null ? (r = Wu, Wu = 16777216, Gu(e, t, n), Wu = r) : Gu(e, t, n));
				break;
			case 30:
				if ((e.flags & Wu) !== 0 && (r = e.memoizedProps.name, r != null && r !== "auto")) {
					var i = e.stateNode;
					i.paired = null, Bl === null && (Bl = /* @__PURE__ */ new Map()), Bl.set(r, i);
				}
				Gu(e, t, n);
				break;
			default: Gu(e, t, n);
		}
	}
	function qu(e) {
		var t = e.alternate;
		if (t !== null && (e = t.child, e !== null)) {
			t.child = null;
			do
				t = e.sibling, e.sibling = null, e = t;
			while (e !== null);
		}
	}
	function Ju(e) {
		var t = e.deletions;
		if (e.flags & 16) {
			if (t !== null) for (var n = 0; n < t.length; n++) {
				var r = t[n];
				cu = r, Zu(r, e);
			}
			qu(e);
		}
		if (e.subtreeFlags & 10256) for (e = e.child; e !== null;) Yu(e), e = e.sibling;
	}
	function Yu(e) {
		switch (e.tag) {
			case 0:
			case 11:
			case 15:
				Ju(e), e.flags & 2048 && Sl(9, e, e.return);
				break;
			case 3:
			case 12:
				Ju(e);
				break;
			case 22:
				var t = e.stateNode;
				e.memoizedState !== null && t._visibility & 2 && (e.return === null || e.return.tag !== 13) ? (t._visibility &= -3, Xu(e)) : Ju(e);
				break;
			default: Ju(e);
		}
	}
	function Xu(e) {
		var t = e.deletions;
		if (e.flags & 16) {
			if (t !== null) for (var n = 0; n < t.length; n++) {
				var r = t[n];
				cu = r, Zu(r, e);
			}
			qu(e);
		}
		for (e = e.child; e !== null;) {
			switch (t = e, t.tag) {
				case 0:
				case 11:
				case 15:
					Sl(8, t, t.return), Xu(t);
					break;
				case 22:
					n = t.stateNode, n._visibility & 2 && (n._visibility &= -3, Xu(t));
					break;
				default: Xu(t);
			}
			e = e.sibling;
		}
	}
	function Zu(e, t) {
		for (; cu !== null;) {
			var n = cu;
			switch (n.tag) {
				case 0:
				case 11:
				case 15:
					Sl(8, n, t);
					break;
				case 23:
				case 22:
					if (n.memoizedState !== null && n.memoizedState.cachePool !== null) {
						var r = n.memoizedState.cachePool.pool;
						r != null && r.refCount++;
					}
					break;
				case 24: Ma(n.memoizedState.cache);
			}
			if (r = n.child, r !== null) r.return = n, cu = r;
			else for (n = e; cu !== null;) {
				r = cu;
				var i = r.sibling, a = r.return;
				if (yu(r), r === n) {
					cu = null;
					break;
				}
				if (i !== null) {
					i.return = a, cu = i;
					break;
				}
				cu = a;
			}
		}
	}
	var Qu = {
		getCacheForType: function(e) {
			var t = wa(Aa), n = t.data.get(e);
			return n === void 0 && (n = e(), t.data.set(e, n)), n;
		},
		cacheSignal: function() {
			return wa(Aa).controller.signal;
		}
	}, $u = typeof WeakMap == "function" ? WeakMap : Map, K = 0, q = null, J = null, Y = 0, X = 0, ed = null, td = !1, nd = !1, rd = !1, id = 0, ad = 0, od = 0, sd = 0, cd = 0, ld = 0, ud = 0, dd = null, fd = null, pd = !1, md = 0, hd = 0, gd = 1e400, _d = null, vd = null, yd = 0, bd = null, xd = null, Sd = 0, Cd = 0, wd = null, Td = null, Ed = null, Dd = null, Od = null, kd = 0, Ad = null;
	function jd() {
		return K & 2 && Y !== 0 ? Y & -Y : F.T === null ? yt() : Pf();
	}
	function Md() {
		if (ld === 0) {
			if (!(Y & 536870912) || V) {
				var e = rt;
				rt <<= 1, !(rt & 3932160) && (rt = 262144), ld = e;
			} else ld = 536870912;
		}
		return e = Ao.current, e !== null && (e.flags |= 32), ld;
	}
	function Nd(e, t) {
		if (t != null) {
			var n = e.stateNode, r = n.ref;
			r === null && (r = n.ref = Pp(_i(e.memoizedProps, n))), Dd === null && (Dd = []), Dd.push(t.bind(null, r));
		}
	}
	function Pd(e, t, n) {
		(e === q && (X === 2 || X === 9) || e.cancelPendingCommit !== null) && (Vd(e, 0), Rd(e, Y, ld, !1)), ft(e, n), K & 2 && e === q || (e === q && (!(K & 2) && (sd |= n), ad === 4 && Rd(e, Y, ld, !1)), Ef(e));
	}
	function Fd(e, t, n) {
		if (K & 6) throw Error(i(327));
		var r = !n && !(t & 127) && (t & e.expiredLanes) === 0 || st(e, t), a = r ? Yd(e, t) : qd(e, t, !0), o = r;
		do {
			if (a === 0) {
				nd && !r && Rd(e, t, 0, !1);
				break;
			}
			if (n = e.current.alternate, o && !Ld(n)) a = qd(e, t, !1), o = !1;
			else {
				if (a === 2) {
					if (o = t, e.errorRecoveryDisabledLanes & o) var s = 0;
					else s = e.pendingLanes & -536870913, s = s === 0 ? s & 536870912 ? 536870912 : 0 : s;
					if (s !== 0) {
						t = s;
						e: {
							var c = e;
							a = dd;
							var l = c.current.memoizedState.isDehydrated;
							if (l && (Vd(c, s).flags |= 256), s = qd(c, s, !1), s !== 2 && s !== 6) {
								if (rd && !l) {
									c.errorRecoveryDisabledLanes |= o, sd |= o, a = 4;
									break e;
								}
								o = fd, fd = a, o !== null && (fd === null ? fd = o : fd.push.apply(fd, o));
							}
							a = s;
						}
						if (o = !1, a !== 2) continue;
					}
				}
				if (a === 1) {
					Vd(e, 0), Rd(e, t, 0, !0);
					break;
				}
				e: {
					switch (r = e, o = a, o) {
						case 0:
						case 1: throw Error(i(345));
						case 4: if ((t & 4194048) !== t && (t & 62914560) !== t) break;
						case 6:
							Rd(r, t, ld, !td);
							break e;
						case 2:
							fd = null;
							break;
						case 3:
						case 5: break;
						default: throw Error(i(329));
					}
					if ((t & 62914560) === t && (a = md + 300 - Be(), 10 < a)) {
						if (Rd(r, t, ld, !td), ot(r, 0, !0) !== 0) break e;
						Sd = t, r.timeoutHandle = gp(Id.bind(null, r, n, fd, _d, pd, t, ld, sd, ud, td, o, "Throttled", -0, 0), a);
						break e;
					}
					Id(r, n, fd, _d, pd, t, ld, sd, ud, td, o, null, -0, 0);
				}
				break;
			}
		} while (1);
		Ef(e);
	}
	function Id(e, t, n, r, i, a, o, s, c, l, u, d, f, p) {
		e.timeoutHandle = -1;
		var m = t.subtreeFlags, h = (a & 335544064) === a;
		d = null, (h || m & 8192 || (m & 16785408) == 16785408) && (d = {
			stylesheets: null,
			count: 0,
			imgCount: 0,
			imgBytes: 0,
			suspenseyImages: [],
			waitingForImages: !0,
			waitingForViewTransition: !1,
			unsuspend: vn
		}, Bl = null, Ku(t, a, d), h && (m = d, h = e.containerInfo, h = (h.nodeType === 9 ? h : h.ownerDocument).__reactViewTransition, h != null && (m.count++, m.waitingForViewTransition = !0, m = nh.bind(m), h.finished.then(m, m))), m = (a & 62914560) === a ? md - Be() : (a & 4194048) === a ? hd - Be() : 0, m = eh(d, m), m !== null) ? (Sd = a, e.cancelPendingCommit = m(nf.bind(null, e, t, a, n, r, i, o, s, c, l, u, d, null, f, p)), Rd(e, a, o, !l)) : nf(e, t, a, n, r, i, o, s, c, l, u, d);
	}
	function Ld(e) {
		for (var t = e;;) {
			var n = t.tag;
			if ((n === 0 || n === 11 || n === 15) && t.flags & 16384 && (n = t.updateQueue, n !== null && (n = n.stores, n !== null))) for (var r = 0; r < n.length; r++) {
				var i = n[r], a = i.getSnapshot;
				i = i.value;
				try {
					if (!Vr(a(), i)) return !1;
				} catch {
					return !1;
				}
			}
			if (n = t.child, t.subtreeFlags & 16384 && n !== null) n.return = t, t = n;
			else {
				if (t === e) break;
				for (; t.sibling === null;) {
					if (t.return === null || t.return === e) return !0;
					t = t.return;
				}
				t.sibling.return = t.return, t = t.sibling;
			}
		}
		return !0;
	}
	function Rd(e, t, n, r) {
		t = ct(e, t), t &= ~cd, t &= ~sd, e.suspendedLanes |= t, e.pingedLanes &= ~t, r && (e.warmLanes |= t), r = e.expirationTimes;
		for (var i = t; 0 < i;) {
			var a = 31 - Qe(i), o = 1 << a;
			r[a] = -1, i &= ~o;
		}
		n !== 0 && mt(e, n, t);
	}
	function zd() {
		return K & 6 ? !0 : (Df(0, !1), !1);
	}
	function Bd() {
		if (J !== null) {
			if (X === 0) var e = J.return;
			else e = J, ga = ha = null, is(e), io = null, ao = 0, e = J;
			for (; e !== null;) bl(e.alternate, e), e = e.return;
			J = null;
		}
	}
	function Vd(e, t) {
		var n = e.timeoutHandle;
		return n !== -1 && (e.timeoutHandle = -1, _p(n)), n = e.cancelPendingCommit, n !== null && (e.cancelPendingCommit = null, n()), Sd = 0, Bd(), q = e, J = n = Pi(e.current, null), Y = t, X = 0, ed = null, td = !1, nd = st(e, t), rd = !1, ud = ld = cd = sd = od = ad = 0, fd = dd = null, pd = !1, id = ct(e, t), wi(), n;
	}
	function Hd(e, t) {
		H = null, F.H = mc, t === Ja || t === Xa ? (t = no(), X = 3) : t === Ya ? (t = no(), X = 4) : X = t === Mc ? 8 : typeof t == "object" && t && typeof t.then == "function" ? 6 : 1, ed = t, J === null && (ad = 1, Ec(e, Hi(t, e.current)));
	}
	function Ud() {
		var e = Ao.current;
		return e === null ? !0 : (Y & 4194048) === Y ? jo === null : (Y & 62914560) === Y || Y & 536870912 ? e === jo : !1;
	}
	function Wd() {
		var e = F.H;
		return F.H = mc, e === null ? mc : e;
	}
	function Gd() {
		var e = F.A;
		return F.A = Qu, e;
	}
	function Kd() {
		ad = 4, td || (Y & 4194048) !== Y && Ao.current !== null || (nd = !0), !(od & 0x7ffffff) && !(sd & 0x7ffffff) || q === null || Rd(q, Y, ld, !1);
	}
	function qd(e, t, n) {
		var r = K;
		K |= 2;
		var i = Wd(), a = Gd();
		(q !== e || Y !== t) && (_d = null, Vd(e, t)), t = !1;
		var o = ad;
		e: do
			try {
				if (X !== 0 && J !== null) {
					var s = J, c = ed;
					switch (X) {
						case 8:
							Bd(), o = 6;
							break e;
						case 3:
						case 2:
						case 9:
						case 6:
							Ao.current === null && (t = !0);
							var l = X;
							if (X = 0, ed = null, $d(e, s, c, l), n && nd) {
								o = 0;
								break e;
							}
							break;
						default: l = X, X = 0, ed = null, $d(e, s, c, l);
					}
				}
				Jd(), o = ad;
				break;
			} catch (t) {
				Hd(e, t);
			}
		while (1);
		return t && e.shellSuspendCounter++, ga = ha = null, K = r, F.H = i, F.A = a, J === null && (q = null, Y = 0, wi()), o;
	}
	function Jd() {
		for (; J !== null;) Zd(J);
	}
	function Yd(e, t) {
		var n = K;
		K |= 2;
		var r = Wd(), a = Gd();
		q !== e || Y !== t ? (_d = null, gd = Be() + 500, Vd(e, t)) : nd = st(e, t);
		e: do
			try {
				if (X !== 0 && J !== null) {
					t = J;
					var o = ed;
					t: switch (X) {
						case 1:
							X = 0, ed = null, $d(e, t, o, 1);
							break;
						case 2:
						case 9:
							if (Qa(o)) {
								X = 0, ed = null, Qd(t);
								break;
							}
							t = function() {
								X !== 2 && X !== 9 || q !== e || (X = 7), Ef(e);
							}, o.then(t, t);
							break e;
						case 3:
							X = 7;
							break e;
						case 4:
							X = 5;
							break e;
						case 7:
							Qa(o) ? (X = 0, ed = null, Qd(t)) : (X = 0, ed = null, $d(e, t, o, 7));
							break;
						case 5:
							var s = null;
							switch (J.tag) {
								case 26: s = J.memoizedState;
								case 5:
								case 27:
									var c = J;
									if (s ? Ym(s) : c.stateNode.complete) {
										X = 0, ed = null;
										var l = c.sibling;
										if (l !== null) J = l;
										else {
											var u = c.return;
											u === null ? J = null : (J = u, ef(u));
										}
										break t;
									}
							}
							X = 0, ed = null, $d(e, t, o, 5);
							break;
						case 6:
							X = 0, ed = null, $d(e, t, o, 6);
							break;
						case 8:
							Bd(), ad = 6;
							break e;
						default: throw Error(i(462));
					}
				}
				Xd();
				break;
			} catch (t) {
				Hd(e, t);
			}
		while (1);
		return ga = ha = null, F.H = r, F.A = a, K = n, J === null ? (q = null, Y = 0, wi(), ad) : 0;
	}
	function Xd() {
		for (; J !== null && !Re();) Zd(J);
	}
	function Zd(e) {
		var t = fl(e.alternate, e, id);
		e.memoizedProps = e.pendingProps, t === null ? ef(e) : J = t;
	}
	function Qd(e) {
		var t = e, n = t.alternate;
		switch (t.tag) {
			case 15:
			case 0:
				t = Kc(n, t, t.pendingProps, t.type, void 0, Y);
				break;
			case 11:
				t = Kc(n, t, t.pendingProps, t.type.render, t.ref, Y);
				break;
			case 5:
				is(t);
				var r = t;
				r === ra && (V ? (la(r), r.tag === 5 && r.stateNode != null && (B = r.stateNode)) : (la(r), V = !0));
			default: bl(n, t), t = J = Fi(t, id), t = fl(n, t, id);
		}
		e.memoizedProps = e.pendingProps, t === null ? ef(e) : J = t;
	}
	function $d(e, t, n, r) {
		ga = ha = null, is(t), io = null, ao = 0;
		var i = t.return;
		try {
			if (jc(e, i, t, n, Y)) {
				ad = 1, Ec(e, Hi(n, e.current)), J = null;
				return;
			}
		} catch (t) {
			if (i !== null) throw J = i, t;
			ad = 1, Ec(e, Hi(n, e.current)), J = null;
			return;
		}
		t.flags & 32768 ? (V || r === 1 ? e = !0 : nd || Y & 536870912 ? e = !1 : (td = e = !0, (r === 2 || r === 9 || r === 3 || r === 6) && (r = Ao.current, r !== null && r.tag === 13 && (r.flags |= 16384))), tf(t, e)) : ef(t);
	}
	function ef(e) {
		var t = e;
		do {
			if (t.flags & 32768) {
				tf(t, td);
				return;
			}
			e = t.return;
			var n = vl(t.alternate, t, id);
			if (n !== null) {
				J = n;
				return;
			}
			if (t = t.sibling, t !== null) {
				J = t;
				return;
			}
			J = t = e;
		} while (t !== null);
		ad === 0 && (ad = 5);
	}
	function tf(e, t) {
		do {
			var n = yl(e.alternate, e);
			if (n !== null) {
				n.flags &= 32767, J = n;
				return;
			}
			if (n = e.return, n !== null && (n.flags |= 32768, n.subtreeFlags = 0, n.deletions = null), !t && (e = e.sibling, e !== null)) {
				J = e;
				return;
			}
			J = e = n;
		} while (e !== null);
		ad = 6, J = null;
	}
	function nf(e, t, n, r, a, o, s, c, l, u, d, f) {
		e.cancelPendingCommit = null;
		do
			df();
		while (yd !== 0);
		if (K & 6) throw Error(i(327));
		if (t !== null) {
			if (t === e.current) throw Error(i(177));
			e === q && (J = q = null, Y = 0), xd = t, bd = e, Sd = n, wd = a, Td = r, rf(e, t, n, s, c, l, f);
		}
	}
	function rf(e, t, n, r, i, a, o) {
		var s = t.lanes | t.childLanes;
		if (Cd = s, s |= Ci, pt(e, n, s, r, i, a), Dd = null, (n & 335544064) === n ? (Od = Fa(e), r = 10262) : (Od = null, r = 10256), (t.subtreeFlags & r) !== 0 || (t.flags & r) !== 0 ? (e.callbackNode = null, e.callbackPriority = 0, yf(We, function() {
			return ff(), null;
		})) : (e.callbackNode = null, e.callbackPriority = 0), zl = !1, r = !!(t.flags & 13878), t.subtreeFlags & 13878 || r) {
			r = F.T, F.T = null, i = I.p, I.p = 2, a = K, K |= 4;
			try {
				pu(e, t, n);
			} finally {
				K = a, I.p = i, F.T = r;
			}
		}
		yd = 1, zl ? Ed = Mp(o, e.containerInfo, Od, sf, cf, of, lf, ff, af, null, null) : (sf(), cf(), lf());
	}
	function af(e) {
		yd !== 0 && (0, bd.onRecoverableError)(e, { componentStack: null });
	}
	function of() {
		yd === 3 && (yd = 0, Pu(xd, bd), yd = 4);
	}
	function sf() {
		if (yd === 1) {
			yd = 0;
			var e = bd, t = xd, n = Sd, r = !!(t.flags & 13878);
			if (t.subtreeFlags & 13878 || r) {
				r = F.T, F.T = null;
				var i = I.p;
				I.p = 2;
				var a = K;
				K |= 4;
				try {
					uu = du = !1, Au(t, e, n), n = cp;
					var o = qr(e.containerInfo), s = n.focusedElem, c = n.selectionRange;
					if (o !== s && s && s.ownerDocument && Kr(s.ownerDocument.documentElement, s)) {
						if (c !== null && Jr(s)) {
							var l = c.start, u = c.end;
							if (u === void 0 && (u = l), "selectionStart" in s) s.selectionStart = l, s.selectionEnd = Math.min(u, s.value.length);
							else {
								var d = s.ownerDocument || document, f = d && d.defaultView || window;
								if (f.getSelection) {
									var p = f.getSelection(), m = s.textContent.length, h = Math.min(c.start, m), g = c.end === void 0 ? h : Math.min(c.end, m);
									!p.extend && h > g && (o = g, g = h, h = o);
									var _ = Gr(s, h), v = Gr(s, g);
									if (_ && v && (p.rangeCount !== 1 || p.anchorNode !== _.node || p.anchorOffset !== _.offset || p.focusNode !== v.node || p.focusOffset !== v.offset)) {
										var y = d.createRange();
										y.setStart(_.node, _.offset), p.removeAllRanges(), h > g ? (p.addRange(y), p.extend(v.node, v.offset)) : (y.setEnd(v.node, v.offset), p.addRange(y));
									}
								}
							}
						}
						for (d = [], p = s; p = p.parentNode;) p.nodeType === 1 && d.push({
							element: p,
							left: p.scrollLeft,
							top: p.scrollTop
						});
						for (typeof s.focus == "function" && s.focus(), s = 0; s < d.length; s++) {
							var b = d[s];
							b.element.scrollLeft = b.left, b.element.scrollTop = b.top;
						}
					}
					gh = !!sp, cp = sp = null;
				} finally {
					K = a, I.p = i, F.T = r;
				}
			}
			e.current = t, yd = 2;
		}
	}
	function cf() {
		if (yd === 2) {
			yd = 0;
			var e = bd, t = xd, n = !!(t.flags & 8772);
			if (t.subtreeFlags & 8772 || n) {
				n = F.T, F.T = null;
				var r = I.p;
				I.p = 2;
				var i = K;
				K |= 4;
				try {
					hu(e, t.alternate, t);
				} finally {
					K = i, I.p = r, F.T = n;
				}
			}
			yd = 3;
		}
	}
	function lf() {
		if (yd === 4 || yd === 3) {
			yd = 0;
			var e = Ed;
			Ed = null, ze();
			var t = bd, n = xd, r = Sd, i = Td, a = (r & 335544064) === r ? 10262 : 10256;
			if ((n.subtreeFlags & a) !== 0 || (n.flags & a) !== 0 ? yd = 5 : (yd = 0, xd = bd = null, uf(t, t.pendingLanes)), a = t.pendingLanes, a === 0 && (vd = null), vt(r), n = n.stateNode, Xe && typeof Xe.onCommitFiberRoot == "function") try {
				Xe.onCommitFiberRoot(Ye, n, void 0, (n.current.flags & 128) == 128);
			} catch {}
			if (i !== null) {
				n = F.T, a = I.p, I.p = 2, F.T = null;
				try {
					for (var o = t.onRecoverableError, s = 0; s < i.length; s++) {
						var c = i[s];
						o(c.value, { componentStack: c.stack });
					}
				} finally {
					F.T = n, I.p = a;
				}
			}
			if (i = Dd, o = Od, Od = null, i !== null && (Dd = null, o === null && (o = []), e !== null)) for (c = 0; c < i.length; c++) n = (0, i[c])(o), n !== void 0 && e.finished.finally(n);
			Sd & 3 && df(), Ef(t), a = t.pendingLanes, r & 261930 && a & 42 ? t === Ad ? kd++ : (kd = 0, Ad = t) : (kd = 0, Ad = null), Df(0, !1);
		}
	}
	function uf(e, t) {
		(e.pooledCacheLanes &= t) === 0 && (t = e.pooledCache, t != null && (e.pooledCache = null, Ma(t)));
	}
	function df() {
		return Ed !== null && (Ed.skipTransition(), Ed = null), sf(), cf(), lf(), ff();
	}
	function ff() {
		if (yd !== 5) return !1;
		var e = bd, t = Cd;
		Cd = 0;
		var n = vt(Sd), r = F.T, a = I.p;
		try {
			I.p = 32 > n ? 32 : n, F.T = null, n = wd, wd = null;
			var o = bd, s = Sd;
			if (yd = 0, xd = bd = null, Sd = 0, K & 6) throw Error(i(331));
			var c = K;
			if (K |= 4, Yu(o.current), Vu(o, o.current, s, n), K = c, Df(0, !1), Xe && typeof Xe.onPostCommitFiberRoot == "function") try {
				Xe.onPostCommitFiberRoot(Ye, o);
			} catch {}
			return !0;
		} finally {
			I.p = a, F.T = r, uf(e, t);
		}
	}
	function pf(e, t, n) {
		t = Hi(n, t), t = Oc(e.stateNode, t, 2), e = _o(e, t, 2), e !== null && (ft(e, 2), Ef(e));
	}
	function Z(e, t, n) {
		if (e.tag === 3) pf(e, e, n);
		else for (; t !== null;) {
			if (t.tag === 3) {
				pf(t, e, n);
				break;
			}
			if (t.tag === 1) {
				var r = t.stateNode;
				if (typeof t.type.getDerivedStateFromError == "function" || typeof r.componentDidCatch == "function" && (vd === null || !vd.has(r))) {
					e = Hi(n, e), n = kc(2), r = _o(t, n, 2), r !== null && (Ac(n, r, t, e), ft(r, 2), Ef(r));
					break;
				}
			}
			t = t.return;
		}
	}
	function mf(e, t, n) {
		var r = e.pingCache;
		if (r === null) {
			r = e.pingCache = new $u();
			var i = /* @__PURE__ */ new Set();
			r.set(t, i);
		} else i = r.get(t), i === void 0 && (i = /* @__PURE__ */ new Set(), r.set(t, i));
		i.has(n) || (rd = !0, i.add(n), e = hf.bind(null, e, t, n), t.then(e, e));
	}
	function hf(e, t, n) {
		var r = e.pingCache;
		r !== null && r.delete(t), e.pingedLanes |= e.suspendedLanes & n, e.warmLanes &= ~n, q === e && (Y & n) === n && (ad === 4 || ad === 3 && (Y & 62914560) === Y && 300 > Be() - md ? K & 2 ? cd |= n : Vd(e, 0) : cd |= n, ud === Y && (ud = 0)), Ef(e);
	}
	function gf(e, t) {
		t === 0 && (t = ut()), e = Di(e, t), e !== null && (ft(e, t), Ef(e));
	}
	function _f(e) {
		var t = e.memoizedState, n = 0;
		t !== null && (n = t.retryLane), gf(e, n);
	}
	function vf(e, t) {
		var n = 0;
		switch (e.tag) {
			case 31:
			case 13:
				var r = e.stateNode, a = e.memoizedState;
				a !== null && (n = a.retryLane);
				break;
			case 19:
				r = e.stateNode;
				break;
			case 22:
				r = e.stateNode._retryCache;
				break;
			default: throw Error(i(314));
		}
		r !== null && r.delete(t), gf(e, n);
	}
	function yf(e, t) {
		return Ie(e, t);
	}
	var bf = null, xf = null, Sf = !1, Cf = !1, wf = !1, Tf = 0;
	function Ef(e) {
		e !== xf && e.next === null && (xf === null ? bf = xf = e : xf = xf.next = e), Cf = !0, Sf || (Sf = !0, Nf());
	}
	function Df(e, t) {
		if (!wf && Cf) {
			wf = !0;
			do
				for (var n = !1, r = bf; r !== null;) {
					if (!t) {
						if (e !== 0) {
							var i = r.pendingLanes;
							if (i === 0) var a = 0;
							else {
								var o = r.suspendedLanes, s = r.pingedLanes;
								a = (1 << 31 - Qe(42 | e) + 1) - 1, a &= i & ~(o & ~s), a = a & 0xc000095 ? a & 0xc000095 | 1 : a ? a | 2 : 0;
							}
							a !== 0 && (n = !0, Mf(r, a));
						} else a = Y, a = ot(r, r === q ? a : 0, r.cancelPendingCommit !== null || r.timeoutHandle !== -1), !(a & 3) || st(r, a) || (n = !0, Mf(r, a));
					}
					r = r.next;
				}
			while (n);
			wf = !1;
		}
	}
	function Of() {
		kf();
	}
	function kf() {
		Cf = Sf = !1;
		var e = 0;
		Tf !== 0 && hp() && (e = Tf);
		for (var t = Be(), n = null, r = bf; r !== null;) {
			var i = r.next, a = Af(r, t);
			a === 0 ? (r.next = null, n === null ? bf = i : n.next = i, i === null && (xf = n)) : (n = r, (e !== 0 || a & 3) && (Cf = !0)), r = i;
		}
		yd !== 0 && yd !== 5 || Df(e, !1), Tf !== 0 && (Tf = 0);
	}
	function Af(e, t) {
		for (var n = e.suspendedLanes, r = e.pingedLanes, i = e.expirationTimes, a = e.pendingLanes & -62914561; 0 < a;) {
			var o = 31 - Qe(a), s = 1 << o, c = i[o];
			c === -1 ? ((s & n) === 0 || (s & r) !== 0) && (i[o] = lt(s, t)) : c <= t && (e.expiredLanes |= s), a &= ~s;
		}
		if (t = q, n = Y, n = ot(e, e === t ? n : 0, e.cancelPendingCommit !== null || e.timeoutHandle !== -1), r = e.callbackNode, n === 0 || e === t && (X === 2 || X === 9) || e.cancelPendingCommit !== null) return r !== null && r !== null && Le(r), e.callbackNode = null, e.callbackPriority = 0;
		if (!(n & 3) || st(e, n)) {
			if (t = n & -n, t === e.callbackPriority) return t;
			switch (r !== null && Le(r), vt(n)) {
				case 2:
				case 8:
					n = Ue;
					break;
				case 32:
					n = We;
					break;
				case 268435456:
					n = Ke;
					break;
				default: n = We;
			}
			return r = jf.bind(null, e), n = Ie(n, r), e.callbackPriority = t, e.callbackNode = n, t;
		}
		return r !== null && r !== null && Le(r), e.callbackPriority = 2, e.callbackNode = null, 2;
	}
	function jf(e, t) {
		if (yd !== 0 && yd !== 5) return e.callbackNode = null, e.callbackPriority = 0, null;
		var n = e.callbackNode;
		if (df() && e.callbackNode !== n) return null;
		var r = Y;
		return r = ot(e, e === q ? r : 0, e.cancelPendingCommit !== null || e.timeoutHandle !== -1), r === 0 ? null : (Fd(e, r, t), Af(e, Be()), e.callbackNode != null && e.callbackNode === n ? jf.bind(null, e) : null);
	}
	function Mf(e, t) {
		if (df()) return null;
		Fd(e, t, !0);
	}
	function Nf() {
		bp(function() {
			K & 6 ? Ie(He, Of) : kf();
		});
	}
	function Pf() {
		if (Tf === 0) {
			var e = Ra;
			e === 0 && (e = nt, nt <<= 1, !(nt & 261888) && (nt = 256)), Tf = e;
		}
		return Tf;
	}
	function Ff(e) {
		return e == null || typeof e == "symbol" || typeof e == "boolean" ? null : typeof e == "function" ? e : _n(e);
	}
	function If(e, t, n, r, i) {
		if (t === "submit" && n && n.stateNode === i) {
			var a = Ff((i[Ct] || null).action), o = r.submitter;
			o && (t = (t = o[Ct] || null) ? Ff(t.formAction) : o.getAttribute("formAction"), t !== null && (a = t, o = null));
			var s = new zn("action", "action", null, r, i);
			e.push({
				event: s,
				listeners: [{
					instance: null,
					listener: function() {
						if (r.defaultPrevented) {
							if (Tf !== 0) {
								var e = new FormData(i, o);
								ec(n, {
									pending: !0,
									data: e,
									method: i.method,
									action: a
								}, null, e);
							}
						} else typeof a == "function" && (s.preventDefault(), e = new FormData(i, o), ec(n, {
							pending: !0,
							data: e,
							method: i.method,
							action: a
						}, a, e));
					},
					currentTarget: i
				}]
			});
		}
	}
	for (var Lf = 0; Lf < mi.length; Lf++) {
		var Rf = mi[Lf];
		hi(Rf.toLowerCase(), "on" + (Rf[0].toUpperCase() + Rf.slice(1)));
	}
	hi(oi, "onAnimationEnd"), hi(si, "onAnimationIteration"), hi(ci, "onAnimationStart"), hi("dblclick", "onDoubleClick"), hi("focusin", "onFocus"), hi("focusout", "onBlur"), hi(li, "onTransitionRun"), hi(ui, "onTransitionStart"), hi(di, "onTransitionCancel"), hi(fi, "onTransitionEnd"), Vt("onMouseEnter", ["mouseout", "mouseover"]), Vt("onMouseLeave", ["mouseout", "mouseover"]), Vt("onPointerEnter", ["pointerout", "pointerover"]), Vt("onPointerLeave", ["pointerout", "pointerover"]), Bt("onChange", "change click focusin focusout input keydown keyup selectionchange".split(" ")), Bt("onSelect", "focusout contextmenu dragend focusin keydown keyup mousedown mouseup selectionchange".split(" ")), Bt("onBeforeInput", [
		"compositionend",
		"keypress",
		"textInput",
		"paste"
	]), Bt("onCompositionEnd", "compositionend focusout keydown keypress keyup mousedown".split(" ")), Bt("onCompositionStart", "compositionstart focusout keydown keypress keyup mousedown".split(" ")), Bt("onCompositionUpdate", "compositionupdate focusout keydown keypress keyup mousedown".split(" "));
	var zf = "abort canplay canplaythrough durationchange emptied encrypted ended error loadeddata loadedmetadata loadstart pause play playing progress ratechange resize seeked seeking stalled suspend timeupdate volumechange waiting".split(" "), Bf = new Set("beforetoggle cancel close invalid load scroll scrollend toggle".split(" ").concat(zf));
	function Vf(e, t) {
		t = !!(t & 4);
		for (var n = 0; n < e.length; n++) {
			var r = e[n], i = r.event;
			r = r.listeners;
			e: {
				var a = void 0;
				if (t) for (var o = r.length - 1; 0 <= o; o--) {
					var s = r[o], c = s.instance, l = s.currentTarget;
					if (s = s.listener, c !== a && i.isPropagationStopped()) break e;
					a = s, i.currentTarget = l;
					try {
						a(i);
					} catch (e) {
						bi(e);
					}
					i.currentTarget = null, a = c;
				}
				else for (o = 0; o < r.length; o++) {
					if (s = r[o], c = s.instance, l = s.currentTarget, s = s.listener, c !== a && i.isPropagationStopped()) break e;
					a = s, i.currentTarget = l;
					try {
						a(i);
					} catch (e) {
						bi(e);
					}
					i.currentTarget = null, a = c;
				}
			}
		}
	}
	function Q(e, t) {
		var n = t[Tt];
		n === void 0 && (n = t[Tt] = /* @__PURE__ */ new Set());
		var r = e + "__bubble";
		n.has(r) || (Gf(t, e, 2, !1), n.add(r));
	}
	function Hf(e, t, n) {
		var r = 0;
		t && (r |= 4), Gf(n, e, r, t);
	}
	var Uf = "_reactListening" + Math.random().toString(36).slice(2);
	function Wf(e) {
		if (!e[Uf]) {
			e[Uf] = !0, Rt.forEach(function(t) {
				t !== "selectionchange" && (Bf.has(t) || Hf(t, !1, e), Hf(t, !0, e));
			});
			var t = e.nodeType === 9 ? e : e.ownerDocument;
			t === null || t[Uf] || (t[Uf] = !0, Hf("selectionchange", !1, t));
		}
	}
	function Gf(e, t, n, r) {
		switch (Ch(t)) {
			case 2:
				var i = _h;
				break;
			case 8:
				i = vh;
				break;
			default: i = yh;
		}
		n = i.bind(null, t, n, e), i = void 0, !On || t !== "touchstart" && t !== "touchmove" && t !== "wheel" || (i = !0), r ? i === void 0 ? e.addEventListener(t, n, !0) : e.addEventListener(t, n, {
			capture: !0,
			passive: i
		}) : i === void 0 ? e.addEventListener(t, n, !1) : e.addEventListener(t, n, { passive: i });
	}
	function Kf(e, t, n, r, i) {
		var a = r;
		if (!(t & 1) && !(t & 2) && r !== null) e: for (;;) {
			if (r === null) return;
			var s = r.tag;
			if (s === 3 || s === 4) {
				var c = r.stateNode.containerInfo;
				if (c === i) break;
				if (s === 4) for (s = r.return; s !== null;) {
					var l = s.tag;
					if ((l === 3 || l === 4) && s.stateNode.containerInfo === i) return;
					s = s.return;
				}
				for (; c !== null;) {
					if (s = Mt(c), s === null) return;
					if (l = s.tag, l === 5 || l === 6 || l === 26 || l === 27) {
						r = a = s;
						continue e;
					}
					c = c.parentNode;
				}
			}
			r = r.return;
		}
		Tn(function() {
			var r = a, i = bn(n), s = [];
			e: {
				var c = pi.get(e);
				if (c !== void 0) {
					var l = zn, u = e;
					switch (e) {
						case "keypress": if (Pn(n) === 0) break e;
						case "keydown":
						case "keyup":
							l = rr;
							break;
						case "focusin":
							u = "focus", l = Jn;
							break;
						case "focusout":
							u = "blur", l = Jn;
							break;
						case "beforeblur":
						case "afterblur":
							l = Jn;
							break;
						case "click": if (n.button === 2) break e;
						case "auxclick":
						case "dblclick":
						case "mousedown":
						case "mousemove":
						case "mouseup":
						case "mouseout":
						case "mouseover":
						case "contextmenu":
							l = Kn;
							break;
						case "drag":
						case "dragend":
						case "dragenter":
						case "dragexit":
						case "dragleave":
						case "dragover":
						case "dragstart":
						case "drop":
							l = qn;
							break;
						case "touchcancel":
						case "touchend":
						case "touchmove":
						case "touchstart":
							l = or;
							break;
						case oi:
						case si:
						case ci:
							l = Yn;
							break;
						case fi:
							l = sr;
							break;
						case "scroll":
						case "scrollend":
							l = Vn;
							break;
						case "wheel":
							l = cr;
							break;
						case "copy":
						case "cut":
						case "paste":
							l = Xn;
							break;
						case "gotpointercapture":
						case "lostpointercapture":
						case "pointercancel":
						case "pointerdown":
						case "pointermove":
						case "pointerout":
						case "pointerover":
						case "pointerup":
							l = ir;
							break;
						case "submit":
							l = ar;
							break;
						case "toggle":
						case "beforetoggle": l = lr;
					}
					var d = !!(t & 4), f = !d && (e === "scroll" || e === "scrollend"), p = d ? c === null ? null : c + "Capture" : c;
					d = [];
					for (var m = r, h; m !== null;) {
						var g = m;
						if (h = g.stateNode, g = g.tag, g !== 5 && g !== 26 && g !== 27 || h === null || p === null || (g = En(m, p), g != null && d.push(qf(m, g, h))), f) break;
						m = m.return;
					}
					0 < d.length && (c = new l(c, u, null, n, i), s.push({
						event: c,
						listeners: d
					}));
				}
			}
			if (!(t & 7)) {
				e: {
					if (l = e === "mouseover" || e === "pointerover", c = e === "mouseout" || e === "pointerout", l && n !== yn && (u = n.relatedTarget || n.fromElement) && (Mt(u) || u[wt])) break e;
					(c || l) && (u = i.window === i ? i : (l = i.ownerDocument) ? l.defaultView || l.parentWindow : window, c ? (l = n.relatedTarget || n.toElement, c = r, l = l ? Mt(l) : null, l !== null && (f = o(l), d = l.tag, l !== f || d !== 5 && d !== 27 && d !== 6) && (l = null)) : (c = null, l = r), c !== l && (d = Kn, g = "onMouseLeave", p = "onMouseEnter", m = "mouse", (e === "pointerout" || e === "pointerover") && (d = ir, g = "onPointerLeave", p = "onPointerEnter", m = "pointer"), f = c == null ? u : Pt(c), h = l == null ? u : Pt(l), u = new d(g, m + "leave", c, n, i), u.target = f, u.relatedTarget = h, g = null, Mt(i) === r && (d = new d(p, m + "enter", l, n, i), d.target = h, d.relatedTarget = f, g = d), f = g, d = c && l ? E(c, l, Yf) : null, c !== null && Xf(s, u, c, d, !1), l !== null && f !== null && Xf(s, f, l, d, !0)));
				}
				e: {
					if (c = r ? Pt(r) : window, l = c.nodeName && c.nodeName.toLowerCase(), l === "select" || l === "input" && c.type === "file") var _ = kr;
					else if (Cr(c)) {
						if (Ar) _ = zr;
						else {
							_ = Lr;
							var v = Ir;
						}
					} else l = c.nodeName, !l || l.toLowerCase() !== "input" || c.type !== "checkbox" && c.type !== "radio" ? r && mn(r.elementType) && (_ = kr) : _ = Rr;
					if (_ &&= _(e, r)) {
						wr(s, _, n, i);
						break e;
					}
					v && v(e, c, r);
				}
				switch (v = r ? Pt(r) : window, e) {
					case "focusin":
						(Cr(v) || v.contentEditable === "true") && (Xr = v, Zr = r, Qr = null);
						break;
					case "focusout":
						Qr = Zr = Xr = null;
						break;
					case "mousedown":
						$r = !0;
						break;
					case "contextmenu":
					case "mouseup":
					case "dragend":
						$r = !1, ei(s, n, i);
						break;
					case "selectionchange": if (Yr) break;
					case "keydown":
					case "keyup": ei(s, n, i);
				}
				var y;
				if (dr) e: {
					switch (e) {
						case "compositionstart":
							var b = "onCompositionStart";
							break e;
						case "compositionend":
							b = "onCompositionEnd";
							break e;
						case "compositionupdate":
							b = "onCompositionUpdate";
							break e;
					}
					b = void 0;
				}
				else yr ? _r(e, n) && (b = "onCompositionEnd") : e === "keydown" && n.keyCode === 229 && (b = "onCompositionStart");
				b && (mr && n.locale !== "ko" && (yr || b !== "onCompositionStart" ? b === "onCompositionEnd" && yr && (y = Nn()) : (An = i, jn = "value" in An ? An.value : An.textContent, yr = !0)), v = Jf(r, b), 0 < v.length && (b = new Zn(b, e, null, n, i), s.push({
					event: b,
					listeners: v
				}), y ? b.data = y : (y = vr(n), y !== null && (b.data = y)))), (y = pr ? br(e, n) : xr(e, n)) && (b = Jf(r, "onBeforeInput"), 0 < b.length && (v = new Zn("onBeforeInput", "beforeinput", null, n, i), s.push({
					event: v,
					listeners: b
				}), v.data = y)), If(s, e, r, n, i);
			}
			Vf(s, t);
		});
	}
	function qf(e, t, n) {
		return {
			instance: e,
			listener: t,
			currentTarget: n
		};
	}
	function Jf(e, t) {
		for (var n = t + "Capture", r = []; e !== null;) {
			var i = e, a = i.stateNode;
			if (i = i.tag, i !== 5 && i !== 26 && i !== 27 || a === null || (i = En(e, n), i != null && r.unshift(qf(e, i, a)), i = En(e, t), i != null && r.push(qf(e, i, a))), e.tag === 3) return r;
			e = e.return;
		}
		return [];
	}
	function Yf(e) {
		if (e === null) return null;
		do
			e = e.return;
		while (e && e.tag !== 5 && e.tag !== 27);
		return e || null;
	}
	function Xf(e, t, n, r, i) {
		for (var a = t._reactName, o = []; n !== null && n !== r;) {
			var s = n, c = s.alternate, l = s.stateNode;
			if (s = s.tag, c !== null && c === r) break;
			s !== 5 && s !== 26 && s !== 27 || l === null || (c = l, i ? (l = En(n, a), l != null && o.unshift(qf(n, l, c))) : i || (l = En(n, a), l != null && o.push(qf(n, l, c)))), n = n.return;
		}
		o.length !== 0 && e.push({
			event: t,
			listeners: o
		});
	}
	var Zf = /\r\n?/g, Qf = /\u0000|\uFFFD/g;
	function $f(e) {
		return (typeof e == "string" ? e : "" + e).replace(Zf, "\n").replace(Qf, "");
	}
	function ep(e, t) {
		return t = $f(t), $f(e) === t;
	}
	function $(e, t, n, r, a, o) {
		switch (n) {
			case "children":
				if (typeof r == "string") t === "body" || t === "textarea" && r === "" || un(e, r);
				else if (typeof r == "number" || typeof r == "bigint") t !== "body" && un(e, "" + r);
				else return;
				break;
			case "className":
				Jt(e, "class", r);
				break;
			case "tabIndex":
				Jt(e, "tabindex", r);
				break;
			case "dir":
			case "role":
			case "viewBox":
			case "width":
			case "height":
				Jt(e, n, r);
				break;
			case "style":
				pn(e, r, o);
				return;
			case "data": if (t !== "object") {
				Jt(e, "data", r);
				break;
			}
			case "src":
			case "href":
				if (r === "" && (t !== "a" || n !== "href") || r == null || typeof r == "function" || typeof r == "symbol" || typeof r == "boolean") {
					e.removeAttribute(n);
					break;
				}
				r = _n(r), e.setAttribute(n, r);
				break;
			case "action":
			case "formAction":
				if (typeof r == "function") {
					e.setAttribute(n, "javascript:throw new Error('A React form was unexpectedly submitted. If you called form.submit() manually, consider using form.requestSubmit() instead. If you\\'re trying to use event.stopPropagation() in a submit event handler, consider also calling event.preventDefault().')");
					break;
				}
				if (typeof o == "function" && (n === "formAction" ? (t !== "input" && $(e, t, "name", a.name, a, null), $(e, t, "formEncType", a.formEncType, a, null), $(e, t, "formMethod", a.formMethod, a, null), $(e, t, "formTarget", a.formTarget, a, null)) : ($(e, t, "encType", a.encType, a, null), $(e, t, "method", a.method, a, null), $(e, t, "target", a.target, a, null))), r == null || typeof r == "symbol" || typeof r == "boolean") {
					e.removeAttribute(n);
					break;
				}
				r = _n(r), e.setAttribute(n, r);
				break;
			case "onClick":
				r != null && (e.onclick = vn);
				return;
			case "onScroll":
				r != null && Q("scroll", e);
				return;
			case "onScrollEnd":
				r != null && Q("scrollend", e);
				return;
			case "dangerouslySetInnerHTML":
				if (r != null) {
					if (typeof r != "object" || !("__html" in r)) throw Error(i(61));
					if (n = r.__html, n != null) {
						if (a.children != null) throw Error(i(60));
						o?.__html !== n && (e.innerHTML = n);
					}
				}
				break;
			case "multiple":
				e.multiple = r && typeof r != "function" && typeof r != "symbol";
				break;
			case "muted":
				e.muted = r && typeof r != "function" && typeof r != "symbol";
				break;
			case "suppressContentEditableWarning":
			case "suppressHydrationWarning":
			case "defaultValue":
			case "defaultChecked":
			case "innerHTML":
			case "ref":
			case "autoFocus": break;
			case "xlinkHref":
				if (r == null || typeof r == "function" || typeof r == "boolean" || typeof r == "symbol") {
					e.removeAttribute("xlink:href");
					break;
				}
				n = _n(r), e.setAttributeNS("http://www.w3.org/1999/xlink", "xlink:href", n);
				break;
			case "contentEditable":
			case "spellCheck":
			case "draggable":
			case "value":
			case "autoReverse":
			case "externalResourcesRequired":
			case "focusable":
			case "preserveAlpha":
				r != null && typeof r != "function" && typeof r != "symbol" ? e.setAttribute(n, r) : e.removeAttribute(n);
				break;
			case "inert":
			case "allowFullScreen":
			case "async":
			case "autoPlay":
			case "controls":
			case "credentialless":
			case "default":
			case "defer":
			case "disabled":
			case "disablePictureInPicture":
			case "disableRemotePlayback":
			case "formNoValidate":
			case "hidden":
			case "loop":
			case "noModule":
			case "noValidate":
			case "open":
			case "playsInline":
			case "readOnly":
			case "required":
			case "reversed":
			case "scoped":
			case "seamless":
			case "itemScope":
				r && typeof r != "function" && typeof r != "symbol" ? e.setAttribute(n, "") : e.removeAttribute(n);
				break;
			case "capture":
			case "download":
				!0 === r ? e.setAttribute(n, "") : !1 !== r && r != null && typeof r != "function" && typeof r != "symbol" ? e.setAttribute(n, r) : e.removeAttribute(n);
				break;
			case "cols":
			case "rows":
			case "size":
			case "span":
				r != null && typeof r != "function" && typeof r != "symbol" && !isNaN(r) && 1 <= r ? e.setAttribute(n, r) : e.removeAttribute(n);
				break;
			case "rowSpan":
			case "start":
				r == null || typeof r == "function" || typeof r == "symbol" || isNaN(r) ? e.removeAttribute(n) : e.setAttribute(n, r);
				break;
			case "popover":
				Q("beforetoggle", e), Q("toggle", e), qt(e, "popover", r);
				break;
			case "xlinkActuate":
				Yt(e, "http://www.w3.org/1999/xlink", "xlink:actuate", r);
				break;
			case "xlinkArcrole":
				Yt(e, "http://www.w3.org/1999/xlink", "xlink:arcrole", r);
				break;
			case "xlinkRole":
				Yt(e, "http://www.w3.org/1999/xlink", "xlink:role", r);
				break;
			case "xlinkShow":
				Yt(e, "http://www.w3.org/1999/xlink", "xlink:show", r);
				break;
			case "xlinkTitle":
				Yt(e, "http://www.w3.org/1999/xlink", "xlink:title", r);
				break;
			case "xlinkType":
				Yt(e, "http://www.w3.org/1999/xlink", "xlink:type", r);
				break;
			case "xmlBase":
				Yt(e, "http://www.w3.org/XML/1998/namespace", "xml:base", r);
				break;
			case "xmlLang":
				Yt(e, "http://www.w3.org/XML/1998/namespace", "xml:lang", r);
				break;
			case "xmlSpace":
				Yt(e, "http://www.w3.org/XML/1998/namespace", "xml:space", r);
				break;
			case "is":
				qt(e, "is", r);
				break;
			case "innerText":
			case "textContent": return;
			default: if (!(2 < n.length) || n[0] !== "o" && n[0] !== "O" || n[1] !== "n" && n[1] !== "N") n = hn.get(n) || n, qt(e, n, r);
			else return;
		}
		z = !0;
	}
	function tp(e, t, n, r, a, o) {
		switch (n) {
			case "style":
				pn(e, r, o);
				return;
			case "dangerouslySetInnerHTML":
				if (r != null) {
					if (typeof r != "object" || !("__html" in r)) throw Error(i(61));
					if (n = r.__html, n != null) {
						if (a.children != null) throw Error(i(60));
						o?.__html !== n && (e.innerHTML = n);
					}
				}
				break;
			case "children":
				if (typeof r == "string") un(e, r);
				else if (typeof r == "number" || typeof r == "bigint") un(e, "" + r);
				else return;
				break;
			case "onScroll":
				r != null && Q("scroll", e);
				return;
			case "onScrollEnd":
				r != null && Q("scrollend", e);
				return;
			case "onClick":
				r != null && (e.onclick = vn);
				return;
			case "suppressContentEditableWarning":
			case "suppressHydrationWarning":
			case "innerHTML":
			case "ref":
			case "innerText":
			case "textContent": return;
			default:
				if (!zt.hasOwnProperty(n)) e: {
					if (n[0] === "o" && n[1] === "n" && (a = n.endsWith("Capture"), o = n.slice(2, a ? n.length - 7 : void 0), t = e[Ct] || null, t = t == null ? null : t[n], typeof t == "function" && e.removeEventListener(o, t, a), typeof r == "function")) {
						typeof t != "function" && t !== null && (n in e ? e[n] = null : e.hasAttribute(n) && e.removeAttribute(n)), e.addEventListener(o, r, a);
						break e;
					}
					z = !0, n in e ? e[n] = r : !0 === r ? e.setAttribute(n, "") : qt(e, n, r);
				}
				return;
		}
		z = !0;
	}
	function np(e, t, n) {
		switch (t) {
			case "div":
			case "span":
			case "svg":
			case "path":
			case "a":
			case "g":
			case "p":
			case "li": break;
			case "img":
				Q("error", e), Q("load", e);
				var r = !1, a = !1, o;
				for (o in n) if (n.hasOwnProperty(o)) {
					var s = n[o];
					if (s != null) switch (o) {
						case "src":
							r = !0;
							break;
						case "srcSet":
							a = !0;
							break;
						case "children":
						case "dangerouslySetInnerHTML": throw Error(i(137, t));
						default: $(e, t, o, s, n, null);
					}
				}
				a && $(e, t, "srcSet", n.srcSet, n, null), r && $(e, t, "src", n.src, n, null);
				return;
			case "input":
				Q("invalid", e);
				var c = o = s = a = null, l = null, u = null;
				for (r in n) if (n.hasOwnProperty(r)) {
					var d = n[r];
					if (d != null) switch (r) {
						case "name":
							a = d;
							break;
						case "type":
							s = d;
							break;
						case "checked":
							l = d;
							break;
						case "defaultChecked":
							u = d;
							break;
						case "value":
							o = d;
							break;
						case "defaultValue":
							c = d;
							break;
						case "children":
						case "dangerouslySetInnerHTML":
							if (d != null) throw Error(i(137, t));
							break;
						default: $(e, t, r, d, n, null);
					}
				}
				an(e, o, c, l, u, s, a, !1);
				return;
			case "select":
				for (a in Q("invalid", e), r = s = o = null, n) if (n.hasOwnProperty(a) && (c = n[a], c != null)) switch (a) {
					case "value":
						o = c;
						break;
					case "defaultValue":
						s = c;
						break;
					case "multiple": r = c;
					default: $(e, t, a, c, n, null);
				}
				t = o, n = s, e.multiple = !!r, t == null ? n != null && sn(e, !!r, n, !0) : sn(e, !!r, t, !1);
				return;
			case "textarea":
				for (s in Q("invalid", e), o = a = r = null, n) if (n.hasOwnProperty(s) && (c = n[s], c != null)) switch (s) {
					case "value":
						r = c;
						break;
					case "defaultValue":
						a = c;
						break;
					case "children":
						o = c;
						break;
					case "dangerouslySetInnerHTML":
						if (c != null) throw Error(i(91));
						break;
					default: $(e, t, s, c, n, null);
				}
				ln(e, r, a, o);
				return;
			case "option":
				for (l in n) n.hasOwnProperty(l) && (r = n[l], r != null) && (l === "selected" ? e.selected = r && typeof r != "function" && typeof r != "symbol" : $(e, t, l, r, n, null));
				return;
			case "dialog":
				Q("beforetoggle", e), Q("toggle", e), Q("cancel", e), Q("close", e);
				break;
			case "iframe":
			case "object":
				Q("load", e);
				break;
			case "video":
			case "audio":
				for (r = 0; r < zf.length; r++) Q(zf[r], e);
				break;
			case "image":
				Q("error", e), Q("load", e);
				break;
			case "details":
				Q("toggle", e);
				break;
			case "embed":
			case "source":
			case "link": Q("error", e), Q("load", e);
			case "area":
			case "base":
			case "br":
			case "col":
			case "hr":
			case "keygen":
			case "meta":
			case "param":
			case "track":
			case "wbr":
			case "menuitem":
				for (u in n) if (n.hasOwnProperty(u) && (r = n[u], r != null)) switch (u) {
					case "children":
					case "dangerouslySetInnerHTML": throw Error(i(137, t));
					default: $(e, t, u, r, n, null);
				}
				return;
			default: if (mn(t)) {
				for (d in n) n.hasOwnProperty(d) && (r = n[d], r !== void 0 && tp(e, t, d, r, n, void 0));
				return;
			}
		}
		for (c in n) n.hasOwnProperty(c) && (r = n[c], r != null && $(e, t, c, r, n, null));
	}
	var rp = {};
	function ip(e, t, n, r) {
		switch (t) {
			case "div":
			case "span":
			case "svg":
			case "path":
			case "a":
			case "g":
			case "p":
			case "li": break;
			case "input":
				var a = null, o = null, s = null, c = null, l = null, u = null, d = null;
				for (m in n) {
					var f = n[m];
					if (n.hasOwnProperty(m) && f != null) switch (m) {
						case "checked":
						case "value": break;
						case "defaultValue": l = f;
						default: r.hasOwnProperty(m) || $(e, t, m, null, r, f);
					}
				}
				for (var p in r) {
					var m = r[p];
					if (f = n[p], r.hasOwnProperty(p) && (m != null || f != null)) switch (p) {
						case "type":
							m !== f && (z = !0), o = m;
							break;
						case "name":
							m !== f && (z = !0), a = m;
							break;
						case "checked":
							m !== f && (z = !0), u = m;
							break;
						case "defaultChecked":
							m !== f && (z = !0), d = m;
							break;
						case "value":
							m !== f && (z = !0), s = m;
							break;
						case "defaultValue":
							m !== f && (z = !0), c = m;
							break;
						case "children":
						case "dangerouslySetInnerHTML":
							if (m != null) throw Error(i(137, t));
							break;
						default: m !== f && $(e, t, p, m, r, f);
					}
				}
				rn(e, s, c, l, u, d, o, a);
				return;
			case "select":
				for (o in m = s = c = p = null, n) if (l = n[o], n.hasOwnProperty(o) && l != null) switch (o) {
					case "value": break;
					case "multiple": m = l;
					default: r.hasOwnProperty(o) || $(e, t, o, null, r, l);
				}
				for (a in r) if (o = r[a], l = n[a], r.hasOwnProperty(a) && (o != null || l != null)) switch (a) {
					case "value":
						o !== l && (z = !0), p = o;
						break;
					case "defaultValue":
						o !== l && (z = !0), c = o;
						break;
					case "multiple": o !== l && (z = !0), s = o;
					default: o !== l && $(e, t, a, o, r, l);
				}
				t = c, n = s, r = m, p == null ? !!r != !!n && (t == null ? sn(e, !!n, n ? [] : "", !1) : sn(e, !!n, t, !0)) : sn(e, !!n, p, !1);
				return;
			case "textarea":
				for (c in m = p = null, n) if (a = n[c], n.hasOwnProperty(c) && a != null && !r.hasOwnProperty(c)) switch (c) {
					case "value":
					case "children": break;
					default: $(e, t, c, null, r, a);
				}
				for (s in r) if (a = r[s], o = n[s], r.hasOwnProperty(s) && (a != null || o != null)) switch (s) {
					case "value":
						a !== o && (z = !0), p = a;
						break;
					case "defaultValue":
						a !== o && (z = !0), m = a;
						break;
					case "children": break;
					case "dangerouslySetInnerHTML":
						if (a != null) throw Error(i(91));
						break;
					default: a !== o && $(e, t, s, a, r, o);
				}
				cn(e, p, m);
				return;
			case "option":
				for (var h in n) p = n[h], n.hasOwnProperty(h) && p != null && !r.hasOwnProperty(h) && (h === "selected" ? e.selected = !1 : $(e, t, h, null, r, p));
				for (l in r) p = r[l], m = n[l], r.hasOwnProperty(l) && p !== m && (p != null || m != null) && (l === "selected" ? (p !== m && (z = !0), e.selected = p && typeof p != "function" && typeof p != "symbol") : $(e, t, l, p, r, m));
				return;
			case "img":
			case "link":
			case "area":
			case "base":
			case "br":
			case "col":
			case "embed":
			case "hr":
			case "keygen":
			case "meta":
			case "param":
			case "source":
			case "track":
			case "wbr":
			case "menuitem":
				for (var g in n) p = n[g], n.hasOwnProperty(g) && p != null && !r.hasOwnProperty(g) && $(e, t, g, null, r, p);
				for (u in r) if (p = r[u], m = n[u], r.hasOwnProperty(u) && p !== m && (p != null || m != null)) switch (u) {
					case "children":
					case "dangerouslySetInnerHTML":
						if (p != null) throw Error(i(137, t));
						break;
					default: $(e, t, u, p, r, m);
				}
				return;
			default: if (mn(t)) {
				for (var _ in n) p = n[_], n.hasOwnProperty(_) && p !== void 0 && !r.hasOwnProperty(_) && tp(e, t, _, void 0, r, p);
				for (d in r) p = r[d], m = n[d], !r.hasOwnProperty(d) || p === m || p === void 0 && m === void 0 || tp(e, t, d, p, r, m);
				return;
			}
		}
		for (var v in n) p = n[v], n.hasOwnProperty(v) && p != null && !r.hasOwnProperty(v) && $(e, t, v, null, r, p);
		for (f in r) p = r[f], m = n[f], !r.hasOwnProperty(f) || p === m || p == null && m == null || $(e, t, f, p, r, m);
	}
	function ap(e) {
		switch (e) {
			case "css":
			case "script":
			case "font":
			case "img":
			case "image":
			case "input":
			case "link": return !0;
			default: return !1;
		}
	}
	function op() {
		if (typeof performance.getEntriesByType == "function") {
			for (var e = 0, t = 0, n = performance.getEntriesByType("resource"), r = 0; r < n.length; r++) {
				var i = n[r], a = i.transferSize, o = i.initiatorType, s = i.duration;
				if (a && s && ap(o)) {
					for (o = 0, s = i.responseEnd, r += 1; r < n.length; r++) {
						var c = n[r], l = c.startTime;
						if (l > s) break;
						var u = c.transferSize, d = c.initiatorType;
						u && ap(d) && (c = c.responseEnd, o += u * (c < s ? 1 : (s - l) / (c - l)));
					}
					if (--r, t += 8 * (a + o) / (i.duration / 1e3), e++, 10 < e) break;
				}
			}
			if (0 < e) return t / e / 1e6;
		}
		return navigator.connection && (e = navigator.connection.downlink, typeof e == "number") ? e : 5;
	}
	var sp = null, cp = null;
	function lp(e) {
		return e.nodeType === 9 ? e : e.ownerDocument;
	}
	function up(e) {
		switch (e) {
			case "http://www.w3.org/2000/svg": return 1;
			case "http://www.w3.org/1998/Math/MathML": return 2;
			default: return 0;
		}
	}
	function dp(e, t) {
		if (e === 0) switch (t) {
			case "svg": return 1;
			case "math": return 2;
			default: return 0;
		}
		return e === 1 && t === "foreignObject" ? 0 : e;
	}
	function fp(e, t, n, r) {
		return n = lp(n).createElement(e), n[St] = r, n[Ct] = t, np(n, e, t), It(n), n;
	}
	function pp(e, t) {
		return e === "textarea" || e === "noscript" || typeof t.children == "string" || typeof t.children == "number" || typeof t.children == "bigint" || typeof t.dangerouslySetInnerHTML == "object" && t.dangerouslySetInnerHTML !== null && t.dangerouslySetInnerHTML.__html != null;
	}
	var mp = null;
	function hp() {
		var e = window.event;
		return e && e.type === "popstate" ? e !== mp && (mp = e, !0) : (mp = null, !1);
	}
	var gp = typeof setTimeout == "function" ? setTimeout : void 0, _p = typeof clearTimeout == "function" ? clearTimeout : void 0, vp = typeof Promise == "function" ? Promise : void 0, yp = typeof requestAnimationFrame == "function" ? requestAnimationFrame : gp, bp = typeof queueMicrotask == "function" ? queueMicrotask : vp === void 0 ? gp : function(e) {
		return vp.resolve(null).then(e).catch(xp);
	};
	function xp(e) {
		setTimeout(function() {
			throw e;
		});
	}
	function Sp(e) {
		return e === "head";
	}
	function Cp(e, t) {
		var n = t, r = 0;
		do {
			var i = n.nextSibling;
			if (e.removeChild(n), i && i.nodeType === 8) {
				if (n = i.data, n === "/$" || n === "/&") {
					if (r === 0) {
						e.removeChild(i), Hh(t);
						return;
					}
					r--;
				} else if (n === "$" || n === "$?" || n === "$~" || n === "$!" || n === "&") r++;
				else if (n === "html") _m(e.ownerDocument.documentElement);
				else if (n === "head") {
					n = e.ownerDocument.head, _m(n);
					for (var a = n.firstChild; a;) {
						var o = a.nextSibling, s = a.nodeName;
						a[kt] || s === "SCRIPT" || s === "STYLE" || s === "LINK" && a.rel.toLowerCase() === "stylesheet" || n.removeChild(a), a = o;
					}
				} else n === "body" && _m(e.ownerDocument.body);
			}
			n = i;
		} while (n);
		Hh(t);
	}
	function wp(e, t) {
		var n = e;
		e = 0;
		do {
			var r = n.nextSibling;
			if (n.nodeType === 1 ? t ? (n._stashedDisplay = n.style.display, n.style.display = "none") : (n.style.display = n._stashedDisplay || "", n.getAttribute("style") === "" && n.removeAttribute("style")) : n.nodeType === 3 && (t ? (n._stashedText = n.nodeValue, n.nodeValue = "") : n.nodeValue = n._stashedText || ""), r && r.nodeType === 8) {
				if (n = r.data, n === "/$") {
					if (e === 0) break;
					e--;
				} else n !== "$" && n !== "$?" && n !== "$~" && n !== "$!" || e++;
			}
			n = r;
		} while (n);
	}
	function Tp(e, t, n) {
		if (t = CSS.escape(t) === t ? t : "r-" + btoa(t).replace(/=/g, ""), e.style.viewTransitionName = t, n != null && (e.style.viewTransitionClass = n), n = getComputedStyle(e), n.display === "inline") {
			if (t = e.getClientRects(), t.length === 1) var r = 1;
			else for (var i = r = 0; i < t.length; i++) {
				var a = t[i];
				0 < a.width && 0 < a.height && r++;
			}
			r === 1 && (e = e.style, e.display = t.length === 1 ? "inline-block" : "block", e.marginTop = "-" + n.paddingTop, e.marginBottom = "-" + n.paddingBottom);
		}
	}
	function Ep(e, t) {
		e = e.style, t = t.style;
		var n = t == null ? null : t.hasOwnProperty("viewTransitionName") ? t.viewTransitionName : t.hasOwnProperty("view-transition-name") ? t["view-transition-name"] : null;
		e.viewTransitionName = n == null || typeof n == "boolean" ? "" : ("" + n).trim(), n = t == null ? null : t.hasOwnProperty("viewTransitionClass") ? t.viewTransitionClass : t.hasOwnProperty("view-transition-class") ? t["view-transition-class"] : null, e.viewTransitionClass = n == null || typeof n == "boolean" ? "" : ("" + n).trim(), e.display === "inline-block" && (t == null ? e.display = e.margin = "" : (n = t.display, e.display = n == null || typeof n == "boolean" ? "" : n, n = t.margin, n == null ? (n = t.hasOwnProperty("marginTop") ? t.marginTop : t["margin-top"], e.marginTop = n == null || typeof n == "boolean" ? "" : n, t = t.hasOwnProperty("marginBottom") ? t.marginBottom : t["margin-bottom"], e.marginBottom = t == null || typeof t == "boolean" ? "" : t) : e.margin = n));
	}
	function Dp(e, t, n) {
		return n = n.ownerDocument.defaultView, {
			rect: e,
			abs: t.position === "absolute" || t.position === "fixed",
			clip: t.clipPath !== "none" || t.overflow !== "visible" || t.filter !== "none" || t.mask !== "none" || t.mask !== "none" || t.borderRadius !== "0px",
			view: 0 <= e.bottom && 0 <= e.right && e.top <= n.innerHeight && e.left <= n.innerWidth
		};
	}
	function Op(e) {
		return Dp(e.getBoundingClientRect(), getComputedStyle(e), e);
	}
	function kp(e) {
		var t = e.getBoundingClientRect();
		t = new DOMRect(t.x + 2e4, t.y + 2e4, t.width, t.height);
		var n = getComputedStyle(e);
		return Dp(t, n, e);
	}
	function Ap(e) {
		return e.documentElement.clientHeight;
	}
	function jp(e) {
		this.addEventListener("load", e), this.addEventListener("error", e);
	}
	function Mp(e, t, n, r, i, a, o, s, c) {
		var l = t.nodeType === 9 ? t : t.ownerDocument;
		try {
			var u = l.startViewTransition({
				update: function() {
					var t = l.defaultView, n = t.navigation && t.navigation.transition, o = l.fonts.status;
					r();
					var s = [];
					if (o === "loaded" && (Ap(l), l.fonts.status === "loading" && s.push(l.fonts.ready)), o = s.length, e !== null) for (var c = e.suspenseyImages, u = 0, d = 0; d < c.length; d++) {
						var f = c[d];
						if (!f.complete) {
							var p = f.getBoundingClientRect();
							if (0 < p.bottom && 0 < p.right && p.top < t.innerHeight && p.left < t.innerWidth) {
								if (u += Xm(f), u > $m) {
									s.length = o;
									break;
								}
								f = new Promise(jp.bind(f)), s.push(f);
							}
						}
					}
					if (0 < s.length) return t = Promise.race([Promise.all(s), new Promise(function(e) {
						return setTimeout(e, 500);
					})]).then(i, i), (n ? Promise.allSettled([n.finished, t]) : t).then(a, a);
					if (i(), n) return n.finished.then(a, a);
					a();
				},
				types: n
			});
			l.__reactViewTransition = u;
			var d = [];
			return u.ready.then(function() {
				for (var e = l.documentElement.getAnimations({ subtree: !0 }), t = 0; t < e.length; t++) {
					var n = e[t], r = n.effect, i = r.pseudoElement;
					if (i != null && i.startsWith("::view-transition")) {
						d.push(n), n = r.getKeyframes();
						for (var a = i = void 0, s = !0, c = 0; c < n.length; c++) {
							var u = n[c], f = u.width;
							if (i === void 0) i = f;
							else if (i !== f) {
								s = !1;
								break;
							}
							if (f = u.height, a === void 0) a = f;
							else if (a !== f) {
								s = !1;
								break;
							}
							delete u.width, delete u.height, u.transform === "none" && delete u.transform;
						}
						s && i !== void 0 && a !== void 0 && (r.setKeyframes(n), s = getComputedStyle(r.target, r.pseudoElement), s.width !== i || s.height !== a) && (s = n[0], s.width = i, s.height = a, s = n[n.length - 1], s.width = i, s.height = a, r.setKeyframes(n));
					}
				}
				o();
			}, function(e) {
				l.__reactViewTransition === u && (l.__reactViewTransition = null);
				try {
					if (typeof e == "object" && e) switch (e.name) {
						case "InvalidStateError": (e.message === "View transition was skipped because document visibility state is hidden." || e.message === "Skipping view transition because document visibility state has become hidden." || e.message === "Skipping view transition because viewport size changed." || e.message === "Transition was aborted because of invalid state") && (e = null);
					}
					e !== null && c(e);
				} finally {
					r(), i(), o();
				}
			}), u.finished.finally(function() {
				for (var e = 0; e < d.length; e++) d[e].cancel();
				l.__reactViewTransition === u && (l.__reactViewTransition = null), s();
			}), u;
		} catch {
			return r(), i(), o(), null;
		}
	}
	function Np(e, t) {
		this._scope = document.documentElement, this._selector = "::view-transition-" + e + "(" + t + ")";
	}
	Np.prototype.animate = function(e, t) {
		return t = typeof t == "number" ? { duration: t } : D({}, t), t.pseudoElement = this._selector, this._scope.animate(e, t);
	}, Np.prototype.getAnimations = function() {
		for (var e = this._scope, t = this._selector, n = e.getAnimations({ subtree: !0 }), r = [], i = 0; i < n.length; i++) {
			var a = n[i].effect;
			a !== null && a.target === e && a.pseudoElement === t && r.push(n[i]);
		}
		return r;
	}, Np.prototype.getComputedStyle = function() {
		return getComputedStyle(this._scope, this._selector);
	};
	function Pp(e) {
		return {
			name: e,
			group: new Np("group", e),
			imagePair: new Np("image-pair", e),
			old: new Np("old", e),
			new: new Np("new", e)
		};
	}
	function Fp(e) {
		this._fragmentFiber = e, this._observers = this._eventListeners = null;
	}
	Fp.prototype.addEventListener = function(e, t, n) {
		var r = null, i = null;
		if (!(n != null && typeof n != "boolean" && (r = n.signal || null, r !== null && r.aborted))) {
			this._eventListeners === null && (this._eventListeners = []);
			var a = this._eventListeners;
			if (Bp(a, e, t, n) === -1) {
				var o = this, s = t;
				n != null && typeof n != "boolean" && !0 === n.once && (s = function(r) {
					o.removeEventListener(e, t, n), typeof t == "function" ? t.call(this, r) : t.handleEvent(r);
				}), r !== null && (i = o.removeEventListener.bind(o, e, t, n), r.addEventListener("abort", i, { once: !0 }), i = r.removeEventListener.bind(r, "abort", i)), r = Rp(n), a.push({
					type: e,
					listener: t,
					optionsOrUseCapture: n,
					attachedListener: s,
					cleanup: i
				}), h(this._fragmentFiber.child, !1, Ip, e, s, r);
			}
			this._eventListeners = a;
		}
	};
	function Ip(e, t, n, r) {
		return b(e).addEventListener(t, n, r), !1;
	}
	Fp.prototype.removeEventListener = function(e, t, n) {
		var r = this._eventListeners;
		if (r !== null && (t = Bp(r, e, t, n), t !== -1)) {
			var i = r[t];
			n = i.attachedListener;
			var a = i.cleanup;
			i = Rp(i.optionsOrUseCapture), h(this._fragmentFiber.child, !1, Lp, e, n, i), r.splice(t, 1), a !== null && a();
		}
	};
	function Lp(e, t, n, r) {
		return b(e).removeEventListener(t, n, r), !1;
	}
	function Rp(e) {
		return e != null && typeof e != "boolean" && (!0 === e.once || e.signal instanceof AbortSignal) ? {
			capture: e.capture,
			passive: e.passive
		} : e;
	}
	function zp(e) {
		return e == null ? "c=0" : typeof e == "boolean" ? "c=" + (e ? "1" : "0") : "c=" + (e.capture ? "1" : "0");
	}
	function Bp(e, t, n, r) {
		if (e.length === 0) return -1;
		r = zp(r);
		for (var i = 0; i < e.length; i++) {
			var a = e[i];
			if (a.type === t && a.listener === n && zp(a.optionsOrUseCapture) === r) return i;
		}
		return -1;
	}
	Fp.prototype.dispatchEvent = function(e) {
		var t = g(this._fragmentFiber);
		if (t === null) return !0;
		t = b(t);
		var n = this._eventListeners;
		if (n !== null && 0 < n.length || !e.bubbles) {
			var r = t.nodeType === 9 ? t.createComment("") : document.createTextNode("");
			if (n) for (var i = 0; i < n.length; i++) {
				var a = n[i];
				r.addEventListener(a.type, a.attachedListener, Rp(a.optionsOrUseCapture));
			}
			if (t.appendChild(r), e = r.dispatchEvent(e), n) for (i = 0; i < n.length; i++) a = n[i], r.removeEventListener(a.type, a.attachedListener, Rp(a.optionsOrUseCapture));
			return t.removeChild(r), e;
		}
		return t.dispatchEvent(e);
	}, Fp.prototype.focus = function(e) {
		h(this._fragmentFiber.child, !0, Vp, e, void 0, void 0);
	};
	function Vp(e, t) {
		return e.tag !== 6 && (e = b(e), pm(e, t));
	}
	Fp.prototype.focusLast = function(e) {
		var t = [];
		h(this._fragmentFiber.child, !0, Hp, t, void 0, void 0);
		for (var n = t.length - 1; 0 <= n && !Vp(t[n], e); n--);
	};
	function Hp(e, t) {
		return t.push(e), !1;
	}
	Fp.prototype.blur = function() {
		var e = g(this._fragmentFiber);
		e !== null && (e = b(e), e = lp(e).activeElement, e !== null && h(this._fragmentFiber.child, !1, Up, e, void 0, void 0));
	};
	function Up(e, t) {
		return e.tag !== 6 && (e = b(e), e === t || e.contains(t) ? (t.blur(), !0) : !1);
	}
	Fp.prototype.observeUsing = function(e) {
		this._observers === null && (this._observers = /* @__PURE__ */ new Set()), this._observers.add(e), h(this._fragmentFiber.child, !1, Wp, e, void 0, void 0);
	};
	function Wp(e, t) {
		return e.tag === 6 || (e = b(e), t.observe(e)), !1;
	}
	Fp.prototype.unobserveUsing = function(e) {
		var t = this._observers;
		if (t !== null && t.has(e)) {
			t.delete(e), h(this._fragmentFiber.child, !1, Gp, e, void 0, void 0);
			for (var n = t = 0; n < Kp.length; n++) {
				var r = Kp[n];
				r.fragmentInstance === this && r.observer === e ? e.unobserve(r.instance) : Kp[t++] = r;
			}
			Kp.length = t;
		}
	};
	function Gp(e, t) {
		return e.tag === 6 || (e = b(e), t.unobserve(e)), !1;
	}
	var Kp = [], qp = !1;
	function Jp(e, t, n) {
		Kp.push({
			fragmentInstance: e,
			observer: t,
			instance: n
		}), qp || (qp = !0, mm(function() {
			qp = !1;
			var e = Kp;
			Kp = [];
			for (var t = 0; t < e.length; t++) {
				var n = e[t];
				n.observer.unobserve(n.instance);
			}
		}));
	}
	Fp.prototype.getClientRects = function() {
		var e = [];
		return h(this._fragmentFiber.child, !1, Yp, e, void 0, void 0), e;
	};
	function Yp(e, t) {
		if (e.tag === 6) {
			e = e.stateNode;
			var n = e.ownerDocument.createRange();
			n.selectNodeContents(e), t.push.apply(t, n.getClientRects());
		} else e = b(e), t.push.apply(t, e.getClientRects());
		return !1;
	}
	Fp.prototype.getRootNode = function(e) {
		var t = g(this._fragmentFiber);
		return t === null ? this : b(t).getRootNode(e);
	}, Fp.prototype.compareDocumentPosition = function(e) {
		var t = g(this._fragmentFiber);
		if (t === null) return Node.DOCUMENT_POSITION_DISCONNECTED;
		var n = [];
		h(this._fragmentFiber.child, !1, Hp, n, void 0, void 0);
		var r = b(t);
		if (n.length === 0) {
			if (n = r, _(this._fragmentFiber)) {
				e: {
					for (t = this._fragmentFiber.return; t !== null;) {
						if (t.tag === 4) {
							t = t.stateNode.containerInfo;
							break e;
						}
						if (t.tag === 3 || t.tag === 5 || t.tag === 27) break;
						t = t.return;
					}
					t = null;
				}
				t != null && (n = t);
			}
			t = this._fragmentFiber;
			var i = r = n.compareDocumentPosition(e);
			return n === e ? i = Node.DOCUMENT_POSITION_CONTAINS : r & Node.DOCUMENT_POSITION_CONTAINED_BY && (n = v(t)[1], n === null ? i = Node.DOCUMENT_POSITION_PRECEDING : (e = b(n).compareDocumentPosition(e), i = e === 0 || e & Node.DOCUMENT_POSITION_FOLLOWING ? Node.DOCUMENT_POSITION_FOLLOWING : Node.DOCUMENT_POSITION_PRECEDING)), i |= Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC;
		}
		t = b(n[0]), i = b(n[n.length - 1]);
		var a = _(this._fragmentFiber) ? t.parentElement : r;
		if (a == null) return Node.DOCUMENT_POSITION_DISCONNECTED;
		r = a.compareDocumentPosition(t) & Node.DOCUMENT_POSITION_CONTAINED_BY, a = a.compareDocumentPosition(i) & Node.DOCUMENT_POSITION_CONTAINED_BY;
		var o = t.compareDocumentPosition(e), s = i.compareDocumentPosition(e), c = o & Node.DOCUMENT_POSITION_CONTAINED_BY || s & Node.DOCUMENT_POSITION_CONTAINED_BY;
		return s = r && a && o & Node.DOCUMENT_POSITION_FOLLOWING && s & Node.DOCUMENT_POSITION_PRECEDING, t = r && t === e || a && i === e || c || s ? Node.DOCUMENT_POSITION_CONTAINED_BY : !r && t === e || !a && i === e ? Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC : o, t & Node.DOCUMENT_POSITION_DISCONNECTED || t & Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC || Xp(t, this._fragmentFiber, n[0], n[n.length - 1], e) ? t : Node.DOCUMENT_POSITION_IMPLEMENTATION_SPECIFIC;
	};
	function Xp(e, t, n, r, i) {
		var a = Mt(i);
		if (e & Node.DOCUMENT_POSITION_CONTAINED_BY) {
			if (n = !!a) e: {
				for (; a !== null;) {
					if (a.tag === 7 && (a === t || a.alternate === t)) {
						n = !0;
						break e;
					}
					a = a.return;
				}
				n = !1;
			}
			return n;
		}
		if (e & Node.DOCUMENT_POSITION_CONTAINS) {
			if (a === null) return a = i.ownerDocument, i === a || i === a.documentElement || i === a.body;
			e: {
				for (a = t, t = g(t); a !== null;) {
					if (!(a.tag !== 5 && a.tag !== 3 && a.tag !== 27 || a !== t && a.alternate !== t)) {
						a = !0;
						break e;
					}
					a = a.return;
				}
				a = !1;
			}
			return a;
		}
		return e & Node.DOCUMENT_POSITION_PRECEDING ? ((t = !!a) && !(t = a === n) && (t = E(n, a, T), t === null ? t = !1 : (h(t, !0, C, a, n), a = x, x = null, t = a !== null)), t) : e & Node.DOCUMENT_POSITION_FOLLOWING ? ((t = !!a) && !(t = a === r) && (t = E(r, a, T), t === null ? t = !1 : (h(t, !0, w, a, r), a = x, S = x = null, t = a !== null)), t) : !1;
	}
	function Zp(e, t) {
		var n = e.ownerDocument.createRange();
		n.selectNodeContents(e), e = n.getBoundingClientRect(), window.scrollTo(window.scrollX + e.left, t ? window.scrollY + e.top : window.scrollY + e.bottom - window.innerHeight);
	}
	Fp.prototype.scrollIntoView = function(e) {
		if (typeof e == "object") throw Error(i(566));
		var t = [];
		h(this._fragmentFiber.child, !1, Hp, t, void 0, void 0);
		var n = !1 !== e;
		if (t.length === 0) {
			var r = v(this._fragmentFiber);
			if (r = n ? r[1] || r[0] || g(this._fragmentFiber) : r[0] || r[1], r === null) return;
			if (r.tag === 6) {
				e = b(r), Zp(e, n);
				return;
			}
			if (r = b(r), r.nodeType !== 9) {
				if (r.nodeType === 11) {
					n = "host" in r ? r.host : null, n !== null && n.scrollIntoView(e);
					return;
				}
				r.scrollIntoView(e);
			}
		}
		for (r = n ? t.length - 1 : 0; r !== (n ? -1 : t.length);) {
			var a = t[r];
			a.tag === 6 ? (a = b(a), Zp(a, n)) : b(a).scrollIntoView(e), r += n ? -1 : 1;
		}
	};
	function Qp(e, t) {
		return e = b(e), $p(e, t), !1;
	}
	function $p(e, t) {
		e.reactFragments ??= /* @__PURE__ */ new Set(), e.reactFragments.add(t);
	}
	function em(e, t) {
		var n = t._eventListeners;
		if (n !== null) for (var r = 0; r < n.length; r++) {
			var i = n[r];
			e.addEventListener(i.type, i.attachedListener, Rp(i.optionsOrUseCapture));
		}
		e.nodeType !== 3 && (n = t._observers, n !== null && n.forEach(function(n) {
			for (var r = 0, i = 0; i < Kp.length; i++) {
				var a = Kp[i];
				(a.fragmentInstance !== t || a.observer !== n || a.instance !== e) && (Kp[r++] = a);
			}
			Kp.length = r, n.observe(e);
		}), $p(e, t));
	}
	function tm(e, t) {
		var n = t._eventListeners;
		if (n !== null) for (var r = 0; r < n.length; r++) {
			var i = n[r];
			e.removeEventListener(i.type, i.attachedListener, Rp(i.optionsOrUseCapture));
		}
		e.nodeType !== 3 && (n = t._observers, n !== null && n.forEach(function(n) {
			typeof n.rootMargin == "string" ? Jp(t, n, e) : n.unobserve(e);
		}), e.reactFragments != null && e.reactFragments.delete(t));
	}
	function nm(e) {
		var t = e.firstChild;
		for (t && t.nodeType === 10 && (t = t.nextSibling); t;) {
			var n = t;
			switch (t = t.nextSibling, n.nodeName) {
				case "HTML":
				case "HEAD":
				case "BODY":
					nm(n), jt(n);
					continue;
				case "SCRIPT":
				case "STYLE": continue;
				case "LINK": if (n.rel.toLowerCase() === "stylesheet") continue;
			}
			e.removeChild(n);
		}
	}
	function rm(e, t, n, r) {
		for (; e.nodeType === 1;) {
			var i = n;
			if (e.nodeName.toLowerCase() !== t.toLowerCase()) {
				if (!r && (e.nodeName !== "INPUT" || e.type !== "hidden")) break;
			} else if (!r) {
				if (t === "input" && e.type === "hidden") {
					var a = i.name == null ? null : "" + i.name;
					if (i.type === "hidden" && e.getAttribute("name") === a) return e;
				} else return e;
			} else if (!e[kt]) switch (t) {
				case "meta":
					if (!e.hasAttribute("itemprop")) break;
					return e;
				case "link":
					if (a = e.getAttribute("rel"), a === "stylesheet" && e.hasAttribute("data-precedence") || a !== i.rel || e.getAttribute("href") !== (i.href == null || i.href === "" ? null : i.href) || e.getAttribute("crossorigin") !== (i.crossOrigin == null ? null : i.crossOrigin) || e.getAttribute("title") !== (i.title == null ? null : i.title)) break;
					return e;
				case "style":
					if (e.hasAttribute("data-precedence")) break;
					return e;
				case "script":
					if (a = e.getAttribute("src"), (a !== (i.src == null ? null : i.src) || e.getAttribute("type") !== (i.type == null ? null : i.type) || e.getAttribute("crossorigin") !== (i.crossOrigin == null ? null : i.crossOrigin)) && a && e.hasAttribute("async") && !e.hasAttribute("itemprop")) break;
					return e;
				default: return e;
			}
			if (e = lm(e.nextSibling), e === null) break;
		}
		return null;
	}
	function im(e, t, n) {
		if (t === "") return null;
		for (; e.nodeType !== 3;) if ((e.nodeType !== 1 || e.nodeName !== "INPUT" || e.type !== "hidden") && !n || (e = lm(e.nextSibling), e === null)) return null;
		return e;
	}
	function am(e, t) {
		for (; e.nodeType !== 8;) if ((e.nodeType !== 1 || e.nodeName !== "INPUT" || e.type !== "hidden") && !t || (e = lm(e.nextSibling), e === null)) return null;
		return e;
	}
	function om(e) {
		return e.data === "$?" || e.data === "$~";
	}
	function sm(e) {
		return e.data === "$!" || e.data === "$?" && e.ownerDocument.readyState !== "loading";
	}
	function cm(e, t) {
		var n = e.ownerDocument;
		if (e.data === "$~") e._reactRetry = t;
		else if (e.data !== "$?" || n.readyState !== "loading") t();
		else {
			var r = function() {
				t(), n.removeEventListener("DOMContentLoaded", r);
			};
			n.addEventListener("DOMContentLoaded", r), e._reactRetry = r;
		}
	}
	function lm(e) {
		for (; e != null; e = e.nextSibling) {
			var t = e.nodeType;
			if (t === 1 || t === 3) break;
			if (t === 8) {
				if (t = e.data, t === "$" || t === "$!" || t === "$?" || t === "$~" || t === "&" || t === "F!" || t === "F") break;
				if (t === "/$" || t === "/&") return null;
			}
		}
		return e;
	}
	var um = null;
	function dm(e) {
		e = e.nextSibling;
		for (var t = 0; e;) {
			if (e.nodeType === 8) {
				var n = e.data;
				if (n === "/$" || n === "/&") {
					if (t === 0) return lm(e.nextSibling);
					t--;
				} else n !== "$" && n !== "$!" && n !== "$?" && n !== "$~" && n !== "&" || t++;
			}
			e = e.nextSibling;
		}
		return null;
	}
	function fm(e) {
		e = e.previousSibling;
		for (var t = 0; e;) {
			if (e.nodeType === 8) {
				var n = e.data;
				if (n === "$" || n === "$!" || n === "$?" || n === "$~" || n === "&") {
					if (t === 0) return e;
					t--;
				} else n !== "/$" && n !== "/&" || t++;
			}
			e = e.previousSibling;
		}
		return null;
	}
	function pm(e, t) {
		function n() {
			r = !0;
		}
		if (e.ownerDocument.activeElement === e) return !0;
		var r = !1;
		try {
			e.ownerDocument.addEventListener("focus", n, !0), (e.focus || HTMLElement.prototype.focus).call(e, t);
		} finally {
			e.ownerDocument.removeEventListener("focus", n, !0);
		}
		return r;
	}
	function mm(e) {
		yp(function() {
			yp(function(t) {
				return e(t);
			});
		});
	}
	function hm(e, t, n) {
		switch (t = lp(n), e) {
			case "html":
				if (e = t.documentElement, !e) throw Error(i(452));
				return e;
			case "head":
				if (e = t.head, !e) throw Error(i(453));
				return e;
			case "body":
				if (e = t.body, !e) throw Error(i(454));
				return e;
			default: throw Error(i(451));
		}
	}
	function gm(e, t, n) {
		for (var r in n) {
			var i = n[r];
			n.hasOwnProperty(r) && i != null && $(e, t, r, null, rp, i);
		}
		n.dangerouslySetInnerHTML != null && (e.textContent = ""), e.onclick === vn && (e.onclick = null), jt(e);
	}
	function _m(e) {
		for (var t = e.attributes; t.length;) e.removeAttributeNode(t[0]);
		jt(e);
	}
	var vm = /* @__PURE__ */ new Map(), ym = /* @__PURE__ */ new Set();
	function bm(e) {
		if (typeof e.getRootNode == "function") {
			var t = e.getRootNode();
			if (t.nodeType === 9 || t.nodeType === 11) return t;
		}
		return e.nodeType === 9 ? e : e.ownerDocument;
	}
	var xm = I.d;
	I.d = {
		f: Sm,
		r: Cm,
		D: Em,
		C: Dm,
		L: Om,
		m: km,
		X: jm,
		S: Am,
		M: Mm
	};
	function Sm() {
		var e = xm.f(), t = zd();
		return e || t;
	}
	function Cm(e) {
		var t = Nt(e);
		t !== null && t.tag === 5 && t.type === "form" ? nc(t) : xm.r(e);
	}
	var wm = typeof document > "u" ? null : document;
	function Tm(e, t, n) {
		var r = wm;
		if (r && typeof t == "string" && t) {
			var i = nn(t);
			i = "link[rel=\"" + e + "\"][href=\"" + i + "\"]", typeof n == "string" && (i += "[crossorigin=\"" + n + "\"]"), ym.has(i) || (ym.add(i), e = {
				rel: e,
				crossOrigin: n,
				href: t
			}, r.querySelector(i) === null && (t = r.createElement("link"), np(t, "link", e), It(t), r.head.appendChild(t)));
		}
	}
	function Em(e) {
		xm.D(e), Tm("dns-prefetch", e, null);
	}
	function Dm(e, t) {
		xm.C(e, t), Tm("preconnect", e, t);
	}
	function Om(e, t, n) {
		xm.L(e, t, n);
		var r = wm;
		if (r && e && t) {
			var i = "link[rel=\"preload\"][as=\"" + nn(t) + "\"]";
			t === "image" && n && n.imageSrcSet ? (i += "[imagesrcset=\"" + nn(n.imageSrcSet) + "\"]", typeof n.imageSizes == "string" && (i += "[imagesizes=\"" + nn(n.imageSizes) + "\"]")) : i += "[href=\"" + nn(e) + "\"]";
			var a = i;
			switch (t) {
				case "style":
					a = Pm(e);
					break;
				case "script": a = Rm(e);
			}
			if (!(vm.has(a) || (e = D({
				rel: "preload",
				href: t === "image" && n && n.imageSrcSet ? void 0 : e,
				as: t
			}, n), vm.set(a, e), r.querySelector(i) !== null || t === "style" && r.querySelector(Fm(a)) || t === "script" && r.querySelector(zm(a))))) {
				var o = r.createElement("link");
				np(o, "link", e), t === "style" && (o[At] = !0, o.onload = o.onerror = function() {
					Lt(o);
				}), It(o), r.head.appendChild(o);
			}
		}
	}
	function km(e, t) {
		xm.m(e, t);
		var n = wm;
		if (n && e) {
			var r = t && typeof t.as == "string" ? t.as : "script", i = "link[rel=\"modulepreload\"][as=\"" + nn(r) + "\"][href=\"" + nn(e) + "\"]", a = i;
			switch (r) {
				case "audioworklet":
				case "paintworklet":
				case "serviceworker":
				case "sharedworker":
				case "worker":
				case "script": a = Rm(e);
			}
			if (!vm.has(a) && (e = D({
				rel: "modulepreload",
				href: e
			}, t), vm.set(a, e), n.querySelector(i) === null)) {
				switch (r) {
					case "audioworklet":
					case "paintworklet":
					case "serviceworker":
					case "sharedworker":
					case "worker":
					case "script": if (n.querySelector(zm(a))) return;
				}
				r = n.createElement("link"), np(r, "link", e), It(r), n.head.appendChild(r);
			}
		}
	}
	function Am(e, t, n) {
		xm.S(e, t, n);
		var r = wm;
		if (r && e) {
			var i = Ft(r).hoistableStyles, a = Pm(e);
			t ||= "default";
			var o = i.get(a);
			if (!o) {
				var s = {
					loading: 0,
					preload: null
				};
				if (o = r.querySelector(Fm(a))) s.loading = 5;
				else {
					e = D({
						rel: "stylesheet",
						href: e,
						"data-precedence": t
					}, n), (n = vm.get(a)) && Hm(e, n);
					var c = o = r.createElement("link");
					It(c), np(c, "link", e), c._p = new Promise(function(e, t) {
						c.onload = e, c.onerror = t;
					}), c.addEventListener("load", function() {
						s.loading |= 1;
					}), c.addEventListener("error", function() {
						s.loading |= 2;
					}), s.loading |= 4, Vm(o, t, r);
				}
				o = {
					type: "stylesheet",
					instance: o,
					count: 1,
					state: s
				}, i.set(a, o);
			}
		}
	}
	function jm(e, t) {
		xm.X(e, t);
		var n = wm;
		if (n && e) {
			var r = Ft(n).hoistableScripts, i = Rm(e), a = r.get(i);
			a || (a = n.querySelector(zm(i)), a || (e = D({
				src: e,
				async: !0
			}, t), (t = vm.get(i)) && Um(e, t), a = n.createElement("script"), It(a), np(a, "link", e), n.head.appendChild(a)), a = {
				type: "script",
				instance: a,
				count: 1,
				state: null
			}, r.set(i, a));
		}
	}
	function Mm(e, t) {
		xm.M(e, t);
		var n = wm;
		if (n && e) {
			var r = Ft(n).hoistableScripts, i = Rm(e), a = r.get(i);
			a || (a = n.querySelector(zm(i)), a || (e = D({
				src: e,
				async: !0,
				type: "module"
			}, t), (t = vm.get(i)) && Um(e, t), a = n.createElement("script"), It(a), np(a, "link", e), n.head.appendChild(a)), a = {
				type: "script",
				instance: a,
				count: 1,
				state: null
			}, r.set(i, a));
		}
	}
	function Nm(e, t, n, r) {
		var a = (a = Ce.current) ? bm(a) : null;
		if (!a) throw Error(i(446));
		switch (e) {
			case "meta":
			case "title": return null;
			case "style": return typeof n.precedence == "string" && typeof n.href == "string" ? (n = Pm(n.href), t = Ft(a).hoistableStyles, r = t.get(n), r || (r = {
				type: "style",
				instance: null,
				count: 0,
				state: null
			}, t.set(n, r)), r) : {
				type: "void",
				instance: null,
				count: 0,
				state: null
			};
			case "link":
				if (n.rel === "stylesheet" && typeof n.href == "string" && typeof n.precedence == "string") {
					e = Pm(n.href);
					var o = Ft(a).hoistableStyles, s = o.get(e);
					if (s || (a = a.ownerDocument || a, s = {
						type: "stylesheet",
						instance: null,
						count: 0,
						state: {
							loading: 0,
							preload: null
						}
					}, o.set(e, s), (o = a.querySelector(Fm(e))) ? o._p || (s.instance = o, s.state.loading = 5) : (o = vm.get(e), o || (o = {
						rel: "preload",
						as: "style",
						href: n.href,
						crossOrigin: n.crossOrigin,
						integrity: n.integrity,
						media: n.media,
						hrefLang: n.hrefLang,
						referrerPolicy: n.referrerPolicy
					}, vm.set(e, o)), Lm(a, e, o, s.state))), t && r === null) throw Error(i(528, ""));
					return s;
				}
				if (t && r !== null) throw Error(i(529, ""));
				return null;
			case "script": return t = n.async, n = n.src, typeof n == "string" && t && typeof t != "function" && typeof t != "symbol" ? (n = Rm(n), t = Ft(a).hoistableScripts, r = t.get(n), r || (r = {
				type: "script",
				instance: null,
				count: 0,
				state: null
			}, t.set(n, r)), r) : {
				type: "void",
				instance: null,
				count: 0,
				state: null
			};
			default: throw Error(i(444, e));
		}
	}
	function Pm(e) {
		return "href=\"" + nn(e) + "\"";
	}
	function Fm(e) {
		return "link[rel=\"stylesheet\"][" + e + "]";
	}
	function Im(e) {
		return D({}, e, {
			"data-precedence": e.precedence,
			precedence: null
		});
	}
	function Lm(e, t, n, r) {
		if (t = e.querySelector("link[rel=\"preload\"][as=\"style\"][" + t + "]")) {
			if (!0 !== t[At]) {
				r.loading = 1;
				return;
			}
		} else t = e.createElement("link"), t[At] = !0, t.onload = t.onerror = Lt.bind(null, t), np(t, "link", n), It(t), e.head.appendChild(t);
		r.preload = t, t.addEventListener("load", function() {
			return r.loading |= 1;
		}), t.addEventListener("error", function() {
			return r.loading |= 2;
		});
	}
	function Rm(e) {
		return "[src=\"" + nn(e) + "\"]";
	}
	function zm(e) {
		return "script[async]" + e;
	}
	function Bm(e, t, n) {
		if (t.count++, t.instance === null) switch (t.type) {
			case "style":
				var r = e.querySelector("style[data-href~=\"" + nn(n.href) + "\"]");
				if (r) return t.instance = r, It(r), r;
				var a = D({}, n, {
					"data-href": n.href,
					"data-precedence": n.precedence,
					href: null,
					precedence: null
				});
				return r = (e.ownerDocument || e).createElement("style"), It(r), np(r, "style", a), Vm(r, n.precedence, e), t.instance = r;
			case "stylesheet":
				a = Pm(n.href);
				var o = e.querySelector(Fm(a));
				if (o) return t.state.loading |= 4, t.instance = o, It(o), o;
				r = Im(n), (a = vm.get(a)) && Hm(r, a), o = (e.ownerDocument || e).createElement("link"), It(o);
				var s = o;
				return s._p = new Promise(function(e, t) {
					s.onload = e, s.onerror = t;
				}), np(o, "link", r), t.state.loading |= 4, Vm(o, n.precedence, e), t.instance = o;
			case "script": return o = Rm(n.src), (a = e.querySelector(zm(o))) ? (t.instance = a, It(a), a) : (r = n, (a = vm.get(o)) && (r = D({}, n), Um(r, a)), e = e.ownerDocument || e, a = e.createElement("script"), It(a), np(a, "link", r), e.head.appendChild(a), t.instance = a);
			case "void": return null;
			default: throw Error(i(443, t.type));
		}
		else t.type === "stylesheet" && !(t.state.loading & 4) && (r = t.instance, t.state.loading |= 4, Vm(r, n.precedence, e));
		return t.instance;
	}
	function Vm(e, t, n) {
		for (var r = n.querySelectorAll("link[rel=\"stylesheet\"][data-precedence],style[data-precedence]"), i = r.length ? r[r.length - 1] : null, a = i, o = 0; o < r.length; o++) {
			var s = r[o];
			if (s.dataset.precedence === t) a = s;
			else if (a !== i) break;
		}
		a ? a.parentNode.insertBefore(e, a.nextSibling) : (t = n.nodeType === 9 ? n.head : n, t.insertBefore(e, t.firstChild));
	}
	function Hm(e, t) {
		e.crossOrigin ??= t.crossOrigin, e.referrerPolicy ??= t.referrerPolicy, e.title ??= t.title;
	}
	function Um(e, t) {
		e.crossOrigin ??= t.crossOrigin, e.referrerPolicy ??= t.referrerPolicy, e.integrity ??= t.integrity;
	}
	var Wm = null;
	function Gm(e, t, n) {
		if (Wm === null) {
			var r = /* @__PURE__ */ new Map(), i = Wm = /* @__PURE__ */ new Map();
			i.set(n, r);
		} else i = Wm, r = i.get(n), r || (r = /* @__PURE__ */ new Map(), i.set(n, r));
		if (r.has(e)) return r;
		for (r.set(e, null), n = n.getElementsByTagName(e), i = 0; i < n.length; i++) {
			var a = n[i];
			if (!(a[kt] || a[St] || e === "link" && a.getAttribute("rel") === "stylesheet") && a.namespaceURI !== "http://www.w3.org/2000/svg") {
				var o = a.getAttribute(t) || "";
				o = e + o;
				var s = r.get(o);
				s ? s.push(a) : r.set(o, [a]);
			}
		}
		return r;
	}
	function Km(e, t, n) {
		e = e.ownerDocument || e, e.head.insertBefore(n, t === "title" ? e.querySelector("head > title") : null);
	}
	function qm(e, t, n) {
		if (n === 1 || t.itemProp != null) return !1;
		switch (e) {
			case "meta":
			case "title": return !0;
			case "style":
				if (typeof t.precedence != "string" || typeof t.href != "string" || t.href === "") break;
				return !0;
			case "link":
				if (typeof t.rel != "string" || typeof t.href != "string" || t.href === "" || t.onLoad || t.onError) break;
				return t.rel !== "stylesheet" || (e = t.disabled, typeof t.precedence == "string" && e == null);
			case "script": if (t.async && typeof t.async != "function" && typeof t.async != "symbol" && !t.onLoad && !t.onError && t.src && typeof t.src == "string") return !0;
		}
		return !1;
	}
	function Jm(e, t) {
		return e === "img" && t.src != null && t.src !== "" && t.onLoad == null && t.loading !== "lazy";
	}
	function Ym(e) {
		return !(e.type === "stylesheet" && !(e.state.loading & 3));
	}
	function Xm(e) {
		return (e.width || 100) * (e.height || 100) * (typeof devicePixelRatio == "number" ? devicePixelRatio : 1) * .25;
	}
	function Zm(e, t) {
		typeof t.decode == "function" && (e.imgCount++, t.complete || (e.imgBytes += Xm(t), e.suspenseyImages.push(t)), e = rh.bind(e), t.decode().then(e, e));
	}
	function Qm(e, t, n, r) {
		if (n.type === "stylesheet" && (typeof r.media != "string" || !1 !== matchMedia(r.media).matches) && !(n.state.loading & 4)) {
			if (n.instance === null) {
				var i = Pm(r.href), a = t.querySelector(Fm(i));
				if (a) {
					t = a._p, typeof t == "object" && t && typeof t.then == "function" && (e.count++, e = nh.bind(e), t.then(e, e)), n.state.loading |= 4, n.instance = a, It(a);
					return;
				}
				a = t.ownerDocument || t, r = Im(r), (i = vm.get(i)) && Hm(r, i), a = a.createElement("link"), It(a);
				var o = a;
				o._p = new Promise(function(e, t) {
					o.onload = e, o.onerror = t;
				}), np(a, "link", r), n.instance = a;
			}
			e.stylesheets === null && (e.stylesheets = /* @__PURE__ */ new Map()), e.stylesheets.set(n, t), (t = n.state.preload) && !(n.state.loading & 3) && (e.count++, n = nh.bind(e), t.addEventListener("load", n), t.addEventListener("error", n));
		}
	}
	var $m = 0;
	function eh(e, t) {
		return e.stylesheets && e.count === 0 && ah(e, e.stylesheets), 0 < e.count || 0 < e.imgCount ? function(n) {
			var r = setTimeout(function() {
				if (e.stylesheets && ah(e, e.stylesheets), e.unsuspend) {
					var t = e.unsuspend;
					e.unsuspend = null, t();
				}
			}, 6e4 + t);
			0 < e.imgBytes && $m === 0 && ($m = 62500 * op());
			var i = setTimeout(function() {
				if (e.waitingForImages = !1, e.count === 0 && (e.stylesheets && ah(e, e.stylesheets), e.unsuspend)) {
					var t = e.unsuspend;
					e.unsuspend = null, t();
				}
			}, (e.imgBytes > $m ? 50 : 800) + t);
			return e.unsuspend = n, function() {
				e.unsuspend = null, clearTimeout(r), clearTimeout(i);
			};
		} : null;
	}
	function th(e) {
		if (e.count === 0 && (e.imgCount === 0 || !e.waitingForImages)) {
			if (e.stylesheets) ah(e, e.stylesheets);
			else if (e.unsuspend) {
				var t = e.unsuspend;
				e.unsuspend = null, t();
			}
		}
	}
	function nh() {
		this.count--, th(this);
	}
	function rh() {
		this.imgCount--, th(this);
	}
	var ih = null;
	function ah(e, t) {
		e.stylesheets = null, e.unsuspend !== null && (e.count++, ih = /* @__PURE__ */ new Map(), t.forEach(oh, e), ih = null, nh.call(e));
	}
	function oh(e, t) {
		if (!(t.state.loading & 4)) {
			var n = ih.get(e);
			if (n) var r = n.get(null);
			else {
				n = /* @__PURE__ */ new Map(), ih.set(e, n);
				for (var i = e.querySelectorAll("link[data-precedence],style[data-precedence]"), a = 0; a < i.length; a++) {
					var o = i[a];
					(o.nodeName === "LINK" || o.getAttribute("media") !== "not all") && (n.set(o.dataset.precedence, o), r = o);
				}
				r && n.set(null, r);
			}
			i = t.instance, o = i.getAttribute("data-precedence"), a = n.get(o) || r, a === r && n.set(null, i), n.set(o, i), this.count++, r = nh.bind(this), i.addEventListener("load", r), i.addEventListener("error", r), a ? a.parentNode.insertBefore(i, a.nextSibling) : (e = e.nodeType === 9 ? e.head : e, e.insertBefore(i, e.firstChild)), t.state.loading |= 4;
		}
	}
	var sh = {
		$$typeof: N,
		Provider: null,
		Consumer: null,
		_currentValue: ge,
		_currentValue2: ge,
		_threadCount: 0
	};
	function ch(e, t, n, r, i, a, o, s, c) {
		this.tag = 1, this.containerInfo = e, this.pingCache = this.current = this.pendingChildren = null, this.timeoutHandle = -1, this.callbackNode = this.next = this.pendingContext = this.context = this.cancelPendingCommit = null, this.callbackPriority = 0, this.expirationTimes = dt(-1), this.entangledLanes = this.shellSuspendCounter = this.errorRecoveryDisabledLanes = this.expiredLanes = this.warmLanes = this.pingedLanes = this.suspendedLanes = this.pendingLanes = 0, this.entanglements = dt(0), this.hiddenUpdates = dt(null), this.identifierPrefix = r, this.onUncaughtError = i, this.onCaughtError = a, this.onRecoverableError = o, this.pooledCache = null, this.pooledCacheLanes = 0, this.formState = c, this.transitionTypes = null, this.incompleteTransitions = /* @__PURE__ */ new Map();
	}
	function lh(e, t, n, r, i, a, o, s, c, l, u, d) {
		return e = new ch(e, t, n, o, c, l, u, d, s), t = 1, !0 === a && (t |= 24), a = Mi(3, null, null, t), e.current = a, a.stateNode = e, t = ja(), t.refCount++, e.pooledCache = t, t.refCount++, a.memoizedState = {
			element: r,
			isDehydrated: n,
			cache: t
		}, mo(a), e;
	}
	function uh(e) {
		return e ? (e = Ai, e) : Ai;
	}
	function dh(e, t, n, r, i, a) {
		i = uh(i), r.context === null ? r.context = i : r.pendingContext = i, r = go(t), r.payload = { element: n }, a = a === void 0 ? null : a, a !== null && (r.callback = a), n = _o(e, r, t), n !== null && (Pd(n, e, t), vo(n, e, t));
	}
	function fh(e, t) {
		if (e = e.memoizedState, e !== null && e.dehydrated !== null) {
			var n = e.retryLane;
			e.retryLane = n !== 0 && n < t ? n : t;
		}
	}
	function ph(e, t) {
		fh(e, t), (e = e.alternate) && fh(e, t);
	}
	function mh(e) {
		if (e.tag === 13 || e.tag === 31) {
			var t = Di(e, 67108864);
			t !== null && Pd(t, e, 67108864), ph(e, 67108864);
		}
	}
	function hh(e) {
		if (e.tag === 13 || e.tag === 31) {
			var t = jd();
			t = _t(t);
			var n = Di(e, t);
			n !== null && Pd(n, e, t), ph(e, t);
		}
	}
	var gh = !0;
	function _h(e, t, n, r) {
		var i = F.T;
		F.T = null;
		var a = I.p;
		try {
			I.p = 2, yh(e, t, n, r);
		} finally {
			I.p = a, F.T = i;
		}
	}
	function vh(e, t, n, r) {
		var i = F.T;
		F.T = null;
		var a = I.p;
		try {
			I.p = 8, yh(e, t, n, r);
		} finally {
			I.p = a, F.T = i;
		}
	}
	function yh(e, t, n, r) {
		if (gh) {
			var i = bh(r);
			if (i === null) Kf(e, t, r, xh, n), Mh(e, r);
			else if (Ph(i, e, t, n, r)) r.stopPropagation();
			else if (Mh(e, r), t & 4 && -1 < jh.indexOf(e)) {
				for (; i !== null;) {
					var a = Nt(i);
					if (a !== null) switch (a.tag) {
						case 3:
							if (a = a.stateNode, a.current.memoizedState.isDehydrated) {
								var o = at(a.pendingLanes);
								if (o !== 0) {
									var s = a;
									for (s.pendingLanes |= 2, s.entangledLanes |= 2; o;) {
										var c = 1 << 31 - Qe(o);
										s.entanglements[1] |= c, o &= ~c;
									}
									Ef(a), !(K & 6) && (gd = Be() + 500, Df(0, !1));
								}
							}
							break;
						case 31:
						case 13: s = Di(a, 2), s !== null && Pd(s, a, 2), zd(), ph(a, 2);
					}
					if (a = bh(r), a === null && Kf(e, t, r, xh, n), a === i) break;
					i = a;
				}
				i !== null && r.stopPropagation();
			} else Kf(e, t, r, null, n);
		}
	}
	function bh(e) {
		return e = bn(e), Sh(e);
	}
	var xh = null;
	function Sh(e) {
		if (xh = null, e = Mt(e), e !== null) {
			var t = o(e);
			if (t === null) e = null;
			else {
				var n = t.tag;
				if (n === 13) {
					if (e = s(t), e !== null) return e;
					e = null;
				} else if (n === 31) {
					if (e = c(t), e !== null) return e;
					e = null;
				} else if (n === 3) {
					if (t.stateNode.current.memoizedState.isDehydrated) return t.tag === 3 ? t.stateNode.containerInfo : null;
					e = null;
				} else t !== e && (e = null);
			}
		}
		return xh = e, null;
	}
	function Ch(e) {
		switch (e) {
			case "beforetoggle":
			case "cancel":
			case "click":
			case "close":
			case "contextmenu":
			case "copy":
			case "cut":
			case "auxclick":
			case "dblclick":
			case "dragend":
			case "dragstart":
			case "drop":
			case "focusin":
			case "focusout":
			case "input":
			case "invalid":
			case "keydown":
			case "keypress":
			case "keyup":
			case "mousedown":
			case "mouseup":
			case "paste":
			case "pause":
			case "play":
			case "pointercancel":
			case "pointerdown":
			case "pointerup":
			case "ratechange":
			case "reset":
			case "seeked":
			case "submit":
			case "toggle":
			case "touchcancel":
			case "touchend":
			case "touchstart":
			case "volumechange":
			case "change":
			case "selectionchange":
			case "textInput":
			case "compositionstart":
			case "compositionend":
			case "compositionupdate":
			case "beforeblur":
			case "afterblur":
			case "beforeinput":
			case "blur":
			case "fullscreenchange":
			case "fullscreenerror":
			case "focus":
			case "hashchange":
			case "popstate":
			case "select":
			case "selectstart": return 2;
			case "drag":
			case "dragenter":
			case "dragexit":
			case "dragleave":
			case "dragover":
			case "mousemove":
			case "mouseout":
			case "mouseover":
			case "pointermove":
			case "pointerout":
			case "pointerover":
			case "resize":
			case "scroll":
			case "touchmove":
			case "wheel":
			case "mouseenter":
			case "mouseleave":
			case "pointerenter":
			case "pointerleave": return 8;
			case "message": switch (Ve()) {
				case He: return 2;
				case Ue: return 8;
				case We:
				case Ge: return 32;
				case Ke: return 268435456;
				default: return 32;
			}
			default: return 32;
		}
	}
	var wh = !1, Th = null, Eh = null, Dh = null, Oh = /* @__PURE__ */ new Map(), kh = /* @__PURE__ */ new Map(), Ah = [], jh = "mousedown mouseup touchcancel touchend touchstart auxclick dblclick pointercancel pointerdown pointerup dragend dragstart drop compositionend compositionstart keydown keypress keyup input textInput copy cut paste click change contextmenu reset".split(" ");
	function Mh(e, t) {
		switch (e) {
			case "focusin":
			case "focusout":
				Th = null;
				break;
			case "dragenter":
			case "dragleave":
				Eh = null;
				break;
			case "mouseover":
			case "mouseout":
				Dh = null;
				break;
			case "pointerover":
			case "pointerout":
				Oh.delete(t.pointerId);
				break;
			case "gotpointercapture":
			case "lostpointercapture": kh.delete(t.pointerId);
		}
	}
	function Nh(e, t, n, r, i, a) {
		return e === null || e.nativeEvent !== a ? (e = {
			blockedOn: t,
			domEventName: n,
			eventSystemFlags: r,
			nativeEvent: a,
			targetContainers: [i]
		}, t !== null && (t = Nt(t), t !== null && mh(t)), e) : (e.eventSystemFlags |= r, t = e.targetContainers, i !== null && t.indexOf(i) === -1 && t.push(i), e);
	}
	function Ph(e, t, n, r, i) {
		switch (t) {
			case "focusin": return Th = Nh(Th, e, t, n, r, i), !0;
			case "dragenter": return Eh = Nh(Eh, e, t, n, r, i), !0;
			case "mouseover": return Dh = Nh(Dh, e, t, n, r, i), !0;
			case "pointerover":
				var a = i.pointerId;
				return Oh.set(a, Nh(Oh.get(a) || null, e, t, n, r, i)), !0;
			case "gotpointercapture": return a = i.pointerId, kh.set(a, Nh(kh.get(a) || null, e, t, n, r, i)), !0;
		}
		return !1;
	}
	function Fh(e) {
		var t = Mt(e.target);
		if (t !== null) {
			var n = o(t);
			if (n !== null) {
				if (t = n.tag, t === 13) {
					if (t = s(n), t !== null) {
						e.blockedOn = t, bt(e.priority, function() {
							hh(n);
						});
						return;
					}
				} else if (t === 31) {
					if (t = c(n), t !== null) {
						e.blockedOn = t, bt(e.priority, function() {
							hh(n);
						});
						return;
					}
				} else if (t === 3 && n.stateNode.current.memoizedState.isDehydrated) {
					e.blockedOn = n.tag === 3 ? n.stateNode.containerInfo : null;
					return;
				}
			}
		}
		e.blockedOn = null;
	}
	function Ih(e) {
		if (e.blockedOn !== null) return !1;
		for (var t = e.targetContainers; 0 < t.length;) {
			var n = bh(e.nativeEvent);
			if (n === null) {
				n = e.nativeEvent;
				var r = new n.constructor(n.type, n);
				yn = r, n.target.dispatchEvent(r), yn = null;
			} else return t = Nt(n), t !== null && mh(t), e.blockedOn = n, !1;
			t.shift();
		}
		return !0;
	}
	function Lh(e, t, n) {
		Ih(e) && n.delete(t);
	}
	function Rh() {
		wh = !1, Th !== null && Ih(Th) && (Th = null), Eh !== null && Ih(Eh) && (Eh = null), Dh !== null && Ih(Dh) && (Dh = null), Oh.forEach(Lh), kh.forEach(Lh);
	}
	function zh(e, n) {
		e.blockedOn === n && (e.blockedOn = null, wh || (wh = !0, t.unstable_scheduleCallback(t.unstable_NormalPriority, Rh)));
	}
	var Bh = null;
	function Vh(e) {
		Bh !== e && (Bh = e, t.unstable_scheduleCallback(t.unstable_NormalPriority, function() {
			Bh === e && (Bh = null);
			for (var t = 0; t < e.length; t += 3) {
				var n = e[t], r = e[t + 1], i = e[t + 2];
				if (typeof r != "function") {
					if (Sh(r || n) === null) continue;
					break;
				}
				var a = Nt(n);
				a !== null && (e.splice(t, 3), t -= 3, ec(a, {
					pending: !0,
					data: i,
					method: n.method,
					action: r
				}, r, i));
			}
		}));
	}
	function Hh(e) {
		function t(t) {
			return zh(t, e);
		}
		Th !== null && zh(Th, e), Eh !== null && zh(Eh, e), Dh !== null && zh(Dh, e), Oh.forEach(t), kh.forEach(t);
		for (var n = 0; n < Ah.length; n++) {
			var r = Ah[n];
			r.blockedOn === e && (r.blockedOn = null);
		}
		for (; 0 < Ah.length && (n = Ah[0], n.blockedOn === null);) Fh(n), n.blockedOn === null && Ah.shift();
		if (n = (e.ownerDocument || e).$$reactFormReplay, n != null) for (r = 0; r < n.length; r += 3) {
			var i = n[r], a = n[r + 1], o = i[Ct] || null;
			if (typeof a == "function") o || Vh(n);
			else if (o) {
				var s = null;
				if (a && a.hasAttribute("formAction")) {
					if (i = a, o = a[Ct] || null) s = o.formAction;
					else if (Sh(i) !== null) continue;
				} else s = o.action;
				typeof s == "function" ? n[r + 1] = s : (n.splice(r, 3), r -= 3), Vh(n);
			}
		}
	}
	function Uh() {
		function e(e) {
			e.canIntercept && e.info === "react-transition" && e.intercept({
				handler: function() {
					return new Promise(function(e) {
						return i = e;
					});
				},
				focusReset: "manual",
				scroll: "manual"
			});
		}
		function t() {
			i !== null && (i(), i = null), r || setTimeout(n, 20);
		}
		function n() {
			if (!r && !navigation.transition) {
				var e = navigation.currentEntry;
				e && e.url != null && navigation.navigate(e.url, {
					state: e.getState(),
					info: "react-transition",
					history: "replace"
				});
			}
		}
		if (typeof navigation == "object") {
			var r = !1, i = null;
			return navigation.addEventListener("navigate", e), navigation.addEventListener("navigatesuccess", t), navigation.addEventListener("navigateerror", t), setTimeout(n, 100), function() {
				r = !0, navigation.removeEventListener("navigate", e), navigation.removeEventListener("navigatesuccess", t), navigation.removeEventListener("navigateerror", t), i !== null && (i(), i = null);
			};
		}
	}
	function Wh(e) {
		this._internalRoot = e;
	}
	Gh.prototype.render = Wh.prototype.render = function(e) {
		var t = this._internalRoot;
		if (t === null) throw Error(i(409));
		dh(t.current, jd(), e, t, null, null);
	}, Gh.prototype.unmount = Wh.prototype.unmount = function() {
		var e = this._internalRoot;
		if (e !== null) {
			this._internalRoot = null;
			var t = e.containerInfo;
			dh(e.current, 2, null, e, null, null), zd(), t[wt] = null;
		}
	};
	function Gh(e) {
		this._internalRoot = e;
	}
	Gh.prototype.unstable_scheduleHydration = function(e) {
		if (e) {
			var t = yt();
			e = {
				blockedOn: null,
				target: e,
				priority: t
			};
			for (var n = 0; n < Ah.length && t !== 0 && t < Ah[n].priority; n++);
			Ah.splice(n, 0, e), n === 0 && Fh(e);
		}
	};
	var Kh = n.version;
	if (Kh !== "19.3.1") throw Error(i(527, Kh, "19.3.1"));
	I.findDOMNode = function(e) {
		var t = e._reactInternals;
		if (t === void 0) throw typeof e.render == "function" ? Error(i(188)) : (e = Object.keys(e).join(","), Error(i(268, e)));
		return e = d(t), e = e === null ? null : p(e), e = e === null ? null : e.stateNode, e;
	};
	var qh = {
		bundleType: 0,
		version: "19.3.1",
		rendererPackageName: "react-dom",
		currentDispatcherRef: F,
		reconcilerVersion: "19.3.1"
	};
	if (typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ < "u") {
		var Jh = __REACT_DEVTOOLS_GLOBAL_HOOK__;
		if (!Jh.isDisabled && Jh.supportsFiber) try {
			Ye = Jh.inject(qh), Xe = Jh;
		} catch {}
	}
	e.createRoot = function(e, t) {
		if (!a(e)) throw Error(i(299));
		var n = !1, r = "", o = Cc, s = wc, c = Tc;
		return t != null && (!0 === t.unstable_strictMode && (n = !0), t.identifierPrefix !== void 0 && (r = t.identifierPrefix), t.onUncaughtError !== void 0 && (o = t.onUncaughtError), t.onCaughtError !== void 0 && (s = t.onCaughtError), t.onRecoverableError !== void 0 && (c = t.onRecoverableError)), t = lh(e, 1, !1, null, null, n, r, null, o, s, c, Uh), e[wt] = t.current, Wf(e), new Wh(t);
	};
})), g = /* @__PURE__ */ o(((e, t) => {
	function n() {
		if (typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ < "u" && typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE == "function") try {
			__REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(n);
		} catch (e) {
			console.error(e);
		}
	}
	n(), t.exports = h();
})), _ = /* @__PURE__ */ c(u(), 1), v = g();
function y(e, t) {
	if (Object.is(e, t)) return !0;
	if (!e || !t || typeof e != "object" || typeof t != "object") return !1;
	if (Array.isArray(e) || Array.isArray(t)) {
		if (!Array.isArray(e) || !Array.isArray(t) || e.length !== t.length) return !1;
		for (let n = 0; n < e.length; n += 1) if (!Object.is(e[n], t[n])) return !1;
		return !0;
	}
	let n = Object.keys(e), r = Object.keys(t);
	if (n.length !== r.length) return !1;
	for (let r = 0; r < n.length; r += 1) {
		let i = n[r];
		if (!Object.hasOwn(t, i) || !Object.is(e[i], t[i])) return !1;
	}
	return !0;
}
function b({ itemCount: e = 0, itemHeight: t = 44, scrollTop: n = 0, viewportHeight: r = 320, overscan: i = 4, threshold: a = 40 } = {}) {
	let o = Math.max(0, Number(e) || 0), s = Math.max(16, Number(t) || 44);
	if (o === 0) return {
		virtualized: !1,
		startIndex: 0,
		endIndex: 0,
		topPx: 0,
		bottomPx: 0
	};
	if (o <= a) return {
		virtualized: !1,
		startIndex: 0,
		endIndex: o,
		topPx: 0,
		bottomPx: 0
	};
	let c = Math.max(s, Number(r) || 320), l = Math.max(0, Number(n) || 0), u = Math.floor(l / s) - i, d = Math.ceil((l + c) / s) + i, f = Math.max(0, Math.min(o - 1, u)), p = Math.max(f + 1, Math.min(o, d));
	return {
		virtualized: !0,
		startIndex: f,
		endIndex: p,
		topPx: f * s,
		bottomPx: Math.max(0, (o - p) * s)
	};
}
// factory/web/useStoreSelector.js
function x(e, t, n = y) {
	let r = (0, _.useRef)({
		initialized: !1,
		value: void 0
	}), i = () => {
		let i = t(e.getState());
		return r.current.initialized && n(r.current.value, i) ? r.current.value : (r.current = {
			initialized: !0,
			value: i
		}, i);
	};
	return (0, _.useSyncExternalStore)(e.subscribe, i, i);
}
// factory/ui/core.js
var S = (e) => document.getElementById(e), C = (e) => String(e ?? "").replace(/[&<>"']/g, (e) => ({
	"&": "&amp;",
	"<": "&lt;",
	">": "&gt;",
	"\"": "&quot;",
	"'": "&#39;"
})[e]), w = 2400, T = 45, E = 60;
function D(e) {
	return Math.max(w, String(e).length * T);
}
function O(e, { severity: t = "info" } = {}) {
	let n = S("toast"), r = String(e ?? "");
	return !n || !r || (n.setAttribute?.("role", t === "error" ? "alert" : "status"), n.setAttribute?.("aria-live", t === "error" ? "assertive" : "polite"), n.setAttribute?.("data-severity", t), n.textContent === r ? (n.textContent = "", clearTimeout(O.repeatTimer), O.repeatTimer = setTimeout(() => {
		n.textContent = r;
	}, E)) : (clearTimeout(O.repeatTimer), O.repeatTimer = null, n.textContent = r), n.classList.add("show"), clearTimeout(O.timer), O.timer = setTimeout(() => n.classList.remove("show"), D(r))), r;
}
var k = {
	400: "Eingabe prüfen",
	401: "Token setzen (FACTORY_TOKEN)",
	403: "Token oder erlaubte Origin prüfen (FACTORY_TOKEN, FACTORY_EXTRA_ORIGINS)",
	404: "ID oder Route prüfen",
	409: "Zustand neu laden, dann erneut versuchen",
	413: "Eingabe verkleinern",
	429: "kurz warten, dann erneut versuchen"
}, A = {
	forbidden: "Token oder erlaubte Origin prüfen (FACTORY_TOKEN, FACTORY_EXTRA_ORIGINS)",
	not_found: "ID oder Route prüfen",
	unknown_role: "Rolle aus /api/roles wählen",
	session_required: "Session anlegen oder auswählen",
	session_closed: "andere Session wählen",
	too_large: "Eingabe verkleinern",
	patch_disabled: "Patch-Schnittstelle ist deaktiviert"
};
function ee(e, t, n) {
	return n ? `Feld "${n}" korrigieren` : A[t] || k[e] || (e >= 500 ? "erneut versuchen; sonst Log prüfen" : "");
}
function te(e, { status: t = 0, code: n = null, feld: r = null, nextAction: i = "" } = {}) {
	let a = Error(e);
	return a.status = t, a.code = n, a.feld = r, a.nextAction = i || ee(t, n, r), a;
}
async function j(e, t) {
	let n;
	try {
		n = await fetch(e, t);
	} catch {
		throw te("Server nicht erreichbar", { nextAction: "Daemon starten oder Verbindung prüfen" });
	}
	let r = await n.json().catch(() => ({}));
	if (!n.ok) throw te(r.error || "HTTP " + n.status, {
		status: n.status,
		code: r.code || "http_" + n.status,
		feld: r.feld || null,
		nextAction: r.nextAction || ""
	});
	return r;
}
function M(e, t = "") {
	let n = (t ? t + ": " : "") + (e?.message || "Unbekannter Fehler"), r = e?.feld ? " [Feld: " + e.feld + "]" : "", i = e?.nextAction ? " — " + e.nextAction : "", a = n + r + i;
	return O(a, { severity: "error" }), a;
}
// factory/ui/cast.js
var N = [
	{
		role: "orchestrator",
		name: "Kuro",
		accent: "#6ef7c8"
	},
	{
		role: "department-manager",
		name: "Aoi",
		accent: "#c29bff"
	},
	{
		role: "team-lead",
		name: "Ren",
		accent: "#ffae82"
	},
	{
		role: "thinker",
		name: "Sora",
		accent: "#78c8ff"
	},
	{
		role: "atomizer",
		name: "Mio",
		accent: "#ff9ec4"
	},
	{
		role: "editor",
		name: "Yui",
		accent: "#ffe08a"
	},
	{
		role: "crosscheck",
		name: "Nao",
		accent: "#a8f0d8"
	},
	{
		role: "static-analyst",
		name: "Hana",
		accent: "#d8b4ff"
	},
	{
		role: "test-agent",
		name: "Rin",
		accent: "#ffc9a8"
	}
], ne = new Map(N.map((e, t) => [e.role, t]));
function re(e) {
	let t = String(e || ""), n = ne.get(t);
	if (n !== void 0) return n;
	let r = 0;
	for (let e of t) r = r * 31 + e.charCodeAt(0) >>> 0;
	return r % N.length;
}
function ie(e) {
	return N[re(e)];
}
function ae(e) {
	return "/ui/char-" + String(re(e) + 1).padStart(2, "0") + ".jpg";
}
function oe(e) {
	return ie(e).accent;
}
function se(e) {
	let t = String(e || ""), n = N.find((e) => e.role === t);
	return n ? n.name : t;
}
// factory/ui/format.js
var ce = (e) => String(e).padStart(2, "0"), le = () => {
	let e = /* @__PURE__ */ new Date();
	return ce(e.getHours()) + ":" + ce(e.getMinutes()) + ":" + ce(e.getSeconds());
}, ue = (e) => {
	if (!e) return "—";
	let t = new Date(e);
	return Number.isNaN(t.getTime()) ? e : ce(t.getHours()) + ":" + ce(t.getMinutes()) + ":" + ce(t.getSeconds());
}, de = (e) => {
	if (!e) return "—";
	let t = new Date(e);
	return Number.isNaN(t.getTime()) ? String(e) : `${ce(t.getDate())}.${ce(t.getMonth() + 1)}.${t.getFullYear()}`;
}, fe = (e) => e >= 1e3 ? (e / 1e3).toFixed(e >= 1e4 ? 0 : 1) + "k" : String(e || 0);
function pe(e) {
	if (!e) return "";
	let t = Date.now() - new Date(e).getTime();
	if (!Number.isFinite(t) || t < 0) return "";
	let n = Math.floor(t / 1e3);
	if (n < 60) return n + "s";
	let r = Math.floor(n / 60);
	return r < 60 ? r + "m" : Math.floor(r / 60) + "h";
}
function me(e) {
	if (!e.finishedAt) return pe(e.createdAt);
	let t = new Date(e.finishedAt).getTime() - new Date(e.createdAt).getTime();
	return !Number.isFinite(t) || t < 0 ? "" : t < 1e3 ? Math.round(t) + "ms" : Math.round(t / 1e3) + "s";
}
// node_modules/react/cjs/react-jsx-runtime.production.js
var he = /* @__PURE__ */ o(((e) => {
	var t = Symbol.for("react.transitional.element"), n = Symbol.for("react.fragment");
	function r(e, n, r) {
		var i = null;
		if (r !== void 0 && (i = "" + r), n.key !== void 0 && (i = "" + n.key), "key" in n) for (var a in r = {}, n) a !== "key" && (r[a] = n[a]);
		else r = n;
		return n = r.ref, {
			$$typeof: t,
			type: e,
			key: i,
			ref: n === void 0 ? null : n,
			props: r
		};
	}
	e.Fragment = n, e.jsx = r, e.jsxs = r;
})), P = (/* @__PURE__ */ o(((e, t) => {
	t.exports = he();
})))(), F = {
	live: "wach",
	stale: "träge",
	reconnecting: "rufe",
	offline: "stille"
};
function I(e = {}) {
	let t = (e.runningJobs || (e.running ? [{
		id: e.running,
		role: e.runningRole
	}] : [])).map((e) => ({
		...e,
		role: e.role || "gefährte",
		waiting: !1
	})), n = (e.waitingJobs || []).map((e) => ({
		...e,
		role: (e.role || "gefährte") + " (harrt)",
		waiting: !0
	}));
	return [...t, ...n];
}
function ge({ store: e }) {
	let { status: t, routing: n, rpmHist: r, connection: i } = x(e, e.selectors.topbar), [a, o] = (0, _.useState)(() => le());
	(0, _.useEffect)(() => {
		let e = setInterval(() => o(le()), 1e3);
		return () => clearInterval(e);
	}, []);
	let s = I(t), c = n?.keys || [], l = c.reduce((e, t) => e + t.rpm, 0), u = Math.max(1, ...r.length ? r : [1]), d = r.map((e, t) => `${(t * (128 / Math.max(1, r.length - 1))).toFixed(1)},${(26 - e / u * 22).toFixed(1)}`).join(" "), f = i?.state === "offline" ? "dot dead" : s.length ? "dot live" : "dot";
	return /* @__PURE__ */ (0, P.jsxs)("header", {
		className: "top",
		children: [
			/* @__PURE__ */ (0, P.jsxs)("div", {
				className: "brand",
				children: [
					/* @__PURE__ */ (0, P.jsx)("span", {
						className: f,
						id: "dot",
						"aria-hidden": "true"
					}),
					/* @__PURE__ */ (0, P.jsx)("span", {
						className: "word",
						children: "FACTORY"
					}),
					/* @__PURE__ */ (0, P.jsx)("span", {
						className: "sub",
						children: "Gildenhalle"
					})
				]
			}),
			/* @__PURE__ */ (0, P.jsxs)("div", {
				className: "kpistrip",
				children: [
					/* @__PURE__ */ (0, P.jsxs)("div", {
						className: "metric",
						children: [/* @__PURE__ */ (0, P.jsx)("span", {
							className: "k",
							children: "Wartend"
						}), /* @__PURE__ */ (0, P.jsx)("span", {
							className: "v",
							id: "m-queue",
							children: t?.queue || 0
						})]
					}),
					/* @__PURE__ */ (0, P.jsxs)("div", {
						className: "metric wide",
						children: [/* @__PURE__ */ (0, P.jsx)("span", {
							className: "k",
							children: "Im Werk"
						}), /* @__PURE__ */ (0, P.jsx)("span", {
							className: "v sm",
							id: "m-running",
							children: i?.state === "offline" ? "stille" : s.length ? s.map((e) => `${e.role} · ${String(e.id || "—").slice(-6)}`).join(" · ") : "—"
						})]
					}),
					/* @__PURE__ */ (0, P.jsxs)("div", {
						className: "metric",
						children: [/* @__PURE__ */ (0, P.jsx)("span", {
							className: "k",
							children: "Rufe"
						}), /* @__PURE__ */ (0, P.jsx)("span", {
							className: "v",
							id: "m-pings",
							children: t?.board?.pings || 0
						})]
					}),
					/* @__PURE__ */ (0, P.jsxs)("div", {
						className: "metric rpm",
						children: [/* @__PURE__ */ (0, P.jsx)("span", {
							className: "k",
							children: "Schmiede-Atem"
						}), /* @__PURE__ */ (0, P.jsxs)("div", {
							className: "rpmrow",
							children: [
								/* @__PURE__ */ (0, P.jsx)("div", {
									className: "bars",
									id: "m-bars",
									children: c.length ? c.map((e) => {
										let t = Math.max(0, Math.min(1, e.rpm / Math.max(1, e.learnedLimit))), n = Math.max(3, Math.round(t * 26)), r = e.cooldownMs ? "cool" : t > .7 ? "warm" : "hot";
										return /* @__PURE__ */ (0, P.jsx)("span", {
											className: `bar ${r}`,
											style: { height: `${n}px` },
											title: e.key
										}, e.key);
									}) : /* @__PURE__ */ (0, P.jsx)("span", {
										className: "k",
										children: "keine Siegel"
									})
								}),
								/* @__PURE__ */ (0, P.jsx)("span", {
									className: "v sm num",
									id: "m-rpm",
									children: l
								}),
								/* @__PURE__ */ (0, P.jsx)("div", {
									className: "spark",
									children: /* @__PURE__ */ (0, P.jsx)("svg", {
										id: "spark",
										viewBox: "0 0 128 28",
										preserveAspectRatio: "none",
										"aria-hidden": "true",
										children: /* @__PURE__ */ (0, P.jsx)("polyline", { points: d })
									})
								})
							]
						})]
					}),
					/* @__PURE__ */ (0, P.jsxs)("div", {
						className: "metric model",
						children: [/* @__PURE__ */ (0, P.jsx)("span", {
							className: "k",
							children: "Stimme"
						}), /* @__PURE__ */ (0, P.jsx)("span", {
							className: "v sm",
							id: "m-model",
							children: t?.modell || "—"
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, P.jsxs)("div", {
				className: "clock",
				children: [/* @__PURE__ */ (0, P.jsx)("span", {
					className: "conn-badge",
					id: "conn-state",
					"data-state": i?.state || "reconnecting",
					title: i?.error || "",
					children: F[i?.state] || i?.state || "rufe"
				}), /* @__PURE__ */ (0, P.jsx)("span", {
					id: "clock",
					children: a
				})]
			}),
			/* @__PURE__ */ (0, P.jsx)("button", {
				className: "ghost rel",
				id: "release-open",
				type: "button",
				onClick: () => {
					e.openLatestRelease("release-open").catch((t) => e.showToast("Freigaben nicht lesbar: " + t.message));
				},
				children: "Freigaben"
			})
		]
	});
}
// factory/shared/guild-icons.mjs
var _e = Object.freeze({
	anvil: [
		"M4 19h16",
		"M6 19v-7h8l4-3v5h-4v5",
		"M9 12V8h3"
	],
	spark: [
		"M12 3v4",
		"M12 17v4",
		"M3 12h4",
		"M17 12h4",
		"M5.6 5.6l2.8 2.8",
		"M15.6 15.6l2.8 2.8",
		"M18.4 5.6l-2.8 2.8",
		"M8.4 15.6l-2.8 2.8"
	],
	compass: ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z", "m15.5 8.5-2.1 4.9-4.9 2.1 2.1-4.9 4.9-2.1Z"],
	moon: ["M20 15.4A8.5 8.5 0 0 1 8.6 4a8.5 8.5 0 1 0 11.4 11.4Z"],
	leaf: ["M20 4C11 4 5 9.4 5 17c0 1.2.2 2.3.6 3.2C8 14 12 11 18 10", "M4 21c1-4 4-7 9-9"],
	gear: ["M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z", "M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-1.8 1.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-2.6V20a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1-1.8-1.8.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 6.4 14H6v-2.6h.4a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9l-.1-.1 1.8-1.8.1.1a1.7 1.7 0 0 0 1.9.3 1.7 1.7 0 0 0 1-1.6V5h2.6v.4a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1 1.8 1.8-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2v2.6h-.2a1.7 1.7 0 0 0-1.6 1Z"],
	tower: [
		"M6 21V8l3-2v3h6V6l3 2v13",
		"M4 21h16",
		"M10 21v-4h4v4",
		"M9 11h.01M15 11h.01"
	],
	eye: ["M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z", "M12 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z"],
	bolt: ["m13 2-8 12h6l-1 8 9-13h-6l0-7Z"],
	quill: ["M20 4c-6 1-11 5-13 11l-2 5 5-2c6-2 10-7 10-14Z", "M4 20c2-5 6-9 11-11"],
	flask: [
		"M9 3h6",
		"M10 3v6l-5 8a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-8V3",
		"M8 14h8"
	],
	shield: ["M12 3 5 6v5c0 4.7 3 8 7 10 4-2 7-5.3 7-10V6l-7-3Z", "m9 12 2 2 4-4"],
	lens: [
		"M10.8 18.6a7.8 7.8 0 1 0 0-15.6 7.8 7.8 0 0 0 0 15.6Z",
		"m16.5 16.5 4.5 4.5",
		"M8 10h5"
	],
	knot: ["M8.2 8.2c-2.3 2.3-3.4 5.3-2 6.7 1.4 1.4 4.4.3 6.7-2s3.4-5.3 2-6.7c-1.4-1.4-4.4-.3-6.7 2Z", "M15.8 15.8c2.3-2.3 3.4-5.3 2-6.7-1.4-1.4-4.4-.3-6.7 2s-3.4 5.3-2 6.7c1.4 1.4 4.4.3 6.7-2Z"],
	flame: ["M12 22c4 0 7-2.8 7-6.5 0-3.2-2.2-5.4-3.6-7.4C14.3 6.6 13.3 4.8 13 2c-3.6 2.8-5 5.8-4.4 8.4-1.2-.5-2-1.3-2.5-2.4C5 10 5 12.1 5 15.5 5 19.2 8 22 12 22Z", "M12 22c-1.7 0-3-1.4-3-3.1 0-1.7 1.3-3 2.4-4.4.7-.9 1.1-1.8 1.1-3.1 1.7 1.4 2.5 3.1 2.5 5 0 3.1-1.3 5.6-3 5.6Z"],
	crown: [
		"m3 8 4 3 5-6 5 6 4-3-2 10H5L3 8Z",
		"M6 21h12",
		"M9 15h6"
	]
});
Object.freeze(Object.keys(_e));
// factory/web/GuildIcon.jsx
function ve({ name: e, size: t = 16, className: n = "", title: r = "" }) {
	let i = _e[e] || _e.spark;
	return /* @__PURE__ */ (0, P.jsxs)("svg", {
		className: n,
		width: t,
		height: t,
		viewBox: "0 0 24 24",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "1.6",
		strokeLinecap: "round",
		strokeLinejoin: "round",
		role: r ? "img" : void 0,
		"aria-hidden": r ? void 0 : "true",
		focusable: "false",
		children: [r ? /* @__PURE__ */ (0, P.jsx)("title", { children: r }) : null, i.map((e, t) => /* @__PURE__ */ (0, P.jsx)("path", { d: e }, t))]
	});
}
// factory/web/GuildPanel.jsx
function ye(e, t = 78) {
	let n = String(e || "").replace(/\s+/g, " ").trim();
	return n.length > t ? `${n.slice(0, t - 1)}…` : n;
}
function be(e) {
	return (e?.skills || []).map((e) => e?.name).filter(Boolean).join(", ");
}
function L({ store: e }) {
	let t = x(e, (e) => e.guild), n = t?.identities || [], r = t?.team || [];
	return t ? n.length ? /* @__PURE__ */ (0, P.jsxs)("div", {
		className: "sb-section sb-guild",
		children: [
			/* @__PURE__ */ (0, P.jsxs)("div", {
				className: "sb-head",
				children: [/* @__PURE__ */ (0, P.jsx)("span", { children: "GILDE" }), /* @__PURE__ */ (0, P.jsxs)("span", {
					className: "sb-guild-count",
					children: [
						n.length,
						" · Team ",
						r.length,
						"/",
						t.teamSize || 6
					]
				})]
			}),
			/* @__PURE__ */ (0, P.jsxs)("div", {
				className: "sb-guild-team",
				"aria-label": "Gilden-Team",
				children: [r.map((e) => /* @__PURE__ */ (0, P.jsxs)("div", {
					className: "sb-guild-member",
					title: [
						`${e.name} · ${e.roleLabel || e.role}`,
						`XP ${e.xp} · Level ${e.level}`,
						`Router ${e.router?.valid || 0}/${e.router?.attempts || 0}`,
						be(e) ? `Skills: ${be(e)}` : "",
						e.latest?.status || e.idle || ""
					].filter(Boolean).join("\n"),
					children: [
						/* @__PURE__ */ (0, P.jsx)("span", {
							className: "sb-guild-icon",
							children: /* @__PURE__ */ (0, P.jsx)(ve, {
								name: e.icon,
								size: 15
							})
						}),
						/* @__PURE__ */ (0, P.jsxs)("span", {
							className: "sb-guild-copy",
							children: [/* @__PURE__ */ (0, P.jsx)("b", { children: e.name }), /* @__PURE__ */ (0, P.jsxs)("small", { children: [
								ye(e.roleLabel || e.role, 22),
								" · Lv ",
								e.level
							] })]
						}),
						/* @__PURE__ */ (0, P.jsxs)("span", {
							className: "sb-guild-xp",
							children: [e.xp, " EP"]
						})
					]
				}, e.id)), r.length ? null : /* @__PURE__ */ (0, P.jsx)("p", {
					className: "sb-guild-empty",
					children: "Noch keine Team-Slots. Der Pool wächst, sobald Modelle ausgewählt sind."
				})]
			}),
			/* @__PURE__ */ (0, P.jsxs)("details", {
				className: "sb-guild-pool",
				children: [/* @__PURE__ */ (0, P.jsxs)("summary", { children: ["Model-Pool · ", n.length] }), /* @__PURE__ */ (0, P.jsx)("div", {
					className: "sb-guild-list",
					children: n.map((e) => /* @__PURE__ */ (0, P.jsxs)("div", {
						className: "sb-guild-row" + (e.team ? " is-team" : ""),
						title: [
							`${e.provider}/${e.model}`,
							`Rolle ${e.roleLabel || e.role} · Ton ${e.toneLabel || e.tone}`,
							`XP ${e.xp} · Router ${e.router?.valid || 0}/${e.router?.attempts || 0}`,
							`${e.stats?.completed || 0} sauber · ${e.stats?.jobs || 0} Aufträge`,
							be(e) ? `Skills: ${be(e)}` : "",
							e.latest?.stage || e.stage || ""
						].filter(Boolean).join("\n"),
						children: [
							/* @__PURE__ */ (0, P.jsx)("span", {
								className: "sb-guild-icon",
								children: /* @__PURE__ */ (0, P.jsx)(ve, {
									name: e.icon,
									size: 14
								})
							}),
							/* @__PURE__ */ (0, P.jsxs)("span", {
								className: "sb-guild-copy",
								children: [/* @__PURE__ */ (0, P.jsx)("b", { children: e.name }), /* @__PURE__ */ (0, P.jsx)("small", { children: ye(e.provider + " / " + e.model, 30) })]
							}),
							/* @__PURE__ */ (0, P.jsx)("span", {
								className: "sb-guild-state",
								children: e.team ? "Team" : `Lv ${e.level}`
							})
						]
					}, e.id))
				})]
			})
		]
	}) : /* @__PURE__ */ (0, P.jsxs)("div", {
		className: "sb-section sb-guild",
		children: [/* @__PURE__ */ (0, P.jsxs)("div", {
			className: "sb-head",
			children: [/* @__PURE__ */ (0, P.jsx)("span", { children: "GILDE" }), /* @__PURE__ */ (0, P.jsx)("span", {
				className: "sb-guild-count",
				children: "0"
			})]
		}), /* @__PURE__ */ (0, P.jsx)("p", {
			className: "sb-guild-empty",
			children: "Kein Modell im Pool. In der Rüstkammer Modelle auswählen, dann bekommt jedes Modell/Provider-Paar seine Identität."
		})]
	}) : null;
}
// factory/web/WorkspaceAdd.jsx
function xe(e) {
	let t = String(e || "").split(/[\\/]/).filter(Boolean);
	return t.length ? t[t.length - 1] : "";
}
function Se(e) {
	return String(e || "").replace(/[^A-Za-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 64);
}
function Ce(e, t) {
	let n = String(e || "");
	return n.includes("\\") ? `${n.replace(/[\\/]+$/, "")}\\${t}` : `${n.replace(/\/+$/, "")}/${t}`;
}
function we({ store: e, open: t, initialPath: n = "", initialName: r = "", notice: i = "", onClose: a }) {
	let [o, s] = (0, _.useState)("pick"), [c, l] = (0, _.useState)(""), [u, d] = (0, _.useState)({
		path: "",
		parent: null,
		entries: [],
		total: 0,
		truncated: !1
	}), [f, p] = (0, _.useState)(""), [m, h] = (0, _.useState)(""), [g, v] = (0, _.useState)(!1), [y, b] = (0, _.useState)(!0), [x, S] = (0, _.useState)(!1), [C, w] = (0, _.useState)(!1), [T, E] = (0, _.useState)(""), D = (0, _.useRef)(null), O = (0, _.useRef)(null), k = (0, _.useRef)(null), A = (0, _.useRef)(0), ee = async (t = "") => {
		let n = ++A.current;
		w(!0), E("");
		try {
			let r = await e.browseWorkspace(t);
			if (n !== A.current) return;
			d(r), l(r.path || "");
		} catch (e) {
			if (n !== A.current) return;
			E(e.message || "Ordner konnte nicht gelesen werden"), l(u.path || "");
		} finally {
			n === A.current && w(!1);
		}
	};
	if ((0, _.useEffect)(() => {
		if (!t) return;
		s("pick"), p(""), b(!0), S(!1), E(""), w(!1), h(Se(r) || ""), v(!1), l(n || "");
		let e = document.activeElement;
		return ee(n || ""), requestAnimationFrame(() => D.current?.focus?.()), () => {
			A.current += 1, e?.focus?.();
		};
	}, [t]), !t) return null;
	let te = () => {
		u.path && (p(u.path), h((e) => g && e.trim() ? e : Se(xe(u.path))), s("confirm"), requestAnimationFrame(() => O.current?.focus?.()));
	}, j = (e) => {
		if (e.key === "Escape") {
			a?.();
			return;
		}
		if (e.key !== "Tab") return;
		let t = [...k.current?.querySelectorAll("button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href]") || []].filter((e) => e.offsetParent !== null);
		if (!t.length) return;
		let n = t[0], r = t[t.length - 1];
		e.shiftKey && document.activeElement === n ? (e.preventDefault(), r.focus()) : !e.shiftKey && document.activeElement === r && (e.preventDefault(), n.focus());
	}, M = (e = null) => {
		let t = String(e ?? D.current?.value ?? c ?? "").trim();
		t && t !== u.path && ee(t);
	};
	return /* @__PURE__ */ (0, P.jsx)("div", {
		className: "workspace-overlay",
		id: "workspace-add",
		role: "dialog",
		"aria-modal": "true",
		"aria-labelledby": "workspace-add-title",
		onClick: (e) => {
			e.target.id === "workspace-add" && a?.();
		},
		onKeyDown: j,
		children: /* @__PURE__ */ (0, P.jsxs)("div", {
			className: "workspace-window",
			ref: k,
			children: [/* @__PURE__ */ (0, P.jsxs)("header", { children: [/* @__PURE__ */ (0, P.jsxs)("div", { children: [/* @__PURE__ */ (0, P.jsx)("span", {
				className: "label",
				children: "Workspace-Registry"
			}), /* @__PURE__ */ (0, P.jsx)("h2", {
				id: "workspace-add-title",
				children: o === "pick" ? "Ordner auswählen" : "Workspace bestätigen"
			})] }), /* @__PURE__ */ (0, P.jsx)("button", {
				className: "ghost",
				type: "button",
				onClick: () => a?.(),
				"aria-label": "Workspace-Dialog schließen",
				children: "esc"
			})] }), o === "pick" ? /* @__PURE__ */ (0, P.jsxs)("div", {
				className: "workspace-body",
				children: [
					/* @__PURE__ */ (0, P.jsx)("p", {
						className: "workspace-hint",
						children: "Wähle einen Ordner im serverseitigen Baum dieses Rechners. Der Pfad wird erst nach der Bestätigung registriert; bestehende Rechte und Schreibgrenzen bleiben unverändert."
					}),
					i ? /* @__PURE__ */ (0, P.jsx)("p", {
						className: "workspace-notice",
						role: "status",
						children: i
					}) : null,
					/* @__PURE__ */ (0, P.jsxs)("div", {
						className: "workspace-pathrow",
						children: [/* @__PURE__ */ (0, P.jsx)("input", {
							ref: D,
							id: "workspace-path",
							"aria-label": "Ordnerpfad",
							value: c,
							onChange: (e) => l(e.target.value),
							onKeyDown: (e) => {
								e.key === "Enter" && M(e.currentTarget.value);
							},
							placeholder: "Absoluter Pfad, z. B. C:\\\\Projekte\\\\Mein-Projekt",
							spellCheck: "false",
							autoComplete: "off"
						}), /* @__PURE__ */ (0, P.jsx)("button", {
							className: "ghost",
							type: "button",
							onClick: () => M(),
							disabled: C,
							children: "Öffnen"
						})]
					}),
					/* @__PURE__ */ (0, P.jsxs)("div", {
						className: "workspace-crumbs",
						children: [/* @__PURE__ */ (0, P.jsx)("button", {
							className: "ghost",
							type: "button",
							disabled: C || !u.parent,
							onClick: () => ee(u.parent),
							children: "↑ übergeordnet"
						}), /* @__PURE__ */ (0, P.jsx)("span", {
							className: "workspace-current",
							title: u.path,
							children: u.path || "—"
						})]
					}),
					/* @__PURE__ */ (0, P.jsx)("div", {
						className: "workspace-dirlist",
						"aria-label": "Unterordner",
						children: u.entries.length ? u.entries.map((e) => /* @__PURE__ */ (0, P.jsxs)("button", {
							type: "button",
							className: "workspace-dir",
							disabled: C,
							onClick: () => ee(Ce(u.path, e)),
							title: e,
							children: [/* @__PURE__ */ (0, P.jsx)("span", {
								"aria-hidden": "true",
								children: "▸"
							}), /* @__PURE__ */ (0, P.jsx)("span", { children: e })]
						}, e)) : /* @__PURE__ */ (0, P.jsx)("div", {
							className: "workspace-empty",
							children: C ? "Lese Ordner …" : "Keine Unterordner"
						})
					}),
					u.truncated ? /* @__PURE__ */ (0, P.jsxs)("p", {
						className: "workspace-hint",
						children: [
							"Nur die ersten ",
							u.entries.length,
							" von ",
							u.total,
							" Ordnern werden angezeigt."
						]
					}) : null,
					T ? /* @__PURE__ */ (0, P.jsx)("p", {
						className: "workspace-error",
						role: "alert",
						children: T
					}) : null,
					/* @__PURE__ */ (0, P.jsxs)("div", {
						className: "workspace-actions",
						children: [/* @__PURE__ */ (0, P.jsx)("button", {
							type: "button",
							className: "ghost",
							onClick: () => a?.(),
							children: "Abbrechen"
						}), /* @__PURE__ */ (0, P.jsx)("button", {
							type: "button",
							className: "primary",
							disabled: C || !u.path,
							onClick: te,
							children: "Diesen Ordner wählen"
						})]
					})
				]
			}) : /* @__PURE__ */ (0, P.jsxs)("div", {
				className: "workspace-body",
				children: [
					/* @__PURE__ */ (0, P.jsx)("p", {
						className: "workspace-hint",
						children: "Der Ordner wird als erlaubter Workspace registriert. Der Pfad ist danach serverseitig gebunden; die Auswahl in der Sidebar zeigt nur Name und Modus."
					}),
					/* @__PURE__ */ (0, P.jsxs)("div", {
						className: "workspace-review",
						id: "workspace-review",
						children: [/* @__PURE__ */ (0, P.jsx)("span", {
							className: "workspace-review-label",
							children: "Ordner"
						}), /* @__PURE__ */ (0, P.jsx)("code", { children: f })]
					}),
					/* @__PURE__ */ (0, P.jsxs)("label", {
						className: "workspace-field",
						htmlFor: "workspace-name",
						children: [/* @__PURE__ */ (0, P.jsx)("span", { children: "Projekt / Label" }), /* @__PURE__ */ (0, P.jsx)("input", {
							ref: O,
							id: "workspace-name",
							value: m,
							onChange: (e) => {
								v(!0), h(Se(e.target.value));
							},
							maxLength: 64,
							placeholder: "z. B. Mein-Projekt",
							autoComplete: "off"
						})]
					}),
					/* @__PURE__ */ (0, P.jsxs)("label", {
						className: "workspace-check",
						children: [/* @__PURE__ */ (0, P.jsx)("input", {
							type: "checkbox",
							checked: y,
							onChange: (e) => {
								b(e.target.checked), e.target.checked && S(!1);
							}
						}), /* @__PURE__ */ (0, P.jsx)("span", { children: "Nur lesen (empfohlen)" })]
					}),
					y ? null : /* @__PURE__ */ (0, P.jsxs)("label", {
						className: "workspace-check workspace-write",
						children: [/* @__PURE__ */ (0, P.jsx)("input", {
							type: "checkbox",
							checked: x,
							onChange: (e) => S(e.target.checked)
						}), /* @__PURE__ */ (0, P.jsx)("span", { children: "Ich bestätige Schreibzugriff auf diesen Ordner. Agenten dürfen dort nur mit der Rollen- und Freigabeprüfung schreiben." })]
					}),
					T ? /* @__PURE__ */ (0, P.jsx)("p", {
						className: "workspace-error",
						role: "alert",
						children: T
					}) : null,
					/* @__PURE__ */ (0, P.jsxs)("div", {
						className: "workspace-actions",
						children: [/* @__PURE__ */ (0, P.jsx)("button", {
							type: "button",
							className: "ghost",
							onClick: () => s("pick"),
							children: "Zurück"
						}), /* @__PURE__ */ (0, P.jsx)("button", {
							type: "button",
							className: "primary",
							disabled: C || !m.trim() || !y && !x,
							onClick: async () => {
								if (!C && f) {
									if (!m.trim()) E("Workspace-Name fehlt");
									else if (!y && !x) E("Schreibzugriff ist nicht bestaetigt");
									else {
										w(!0), E("");
										try {
											await e.registerWorkspace({
												name: m.trim(),
												path: f,
												readOnly: y,
												confirmWritable: x
											}), a?.();
										} catch (e) {
											E(e.message || "Workspace konnte nicht registriert werden");
										} finally {
											w(!1);
										}
									}
								}
							},
							children: C ? "Registriere …" : "Workspace registrieren"
						})]
					})
				]
			})]
		})
	});
}
// factory/web/WorkspaceSidebar.jsx
var Te = {
	live: "Schmiede bereit",
	stale: "Puls träge",
	reconnecting: "Rufe Wache …",
	offline: "Stille"
};
function Ee(e) {
	let t = e.dataTransfer;
	if (!t) return "";
	let n = String(t.getData?.("text/uri-list") || "").split(/\r?\n/).find((e) => e.trim().startsWith("file:"));
	if (n) try {
		let e = new URL(n.trim()), t = decodeURIComponent(e.pathname || "");
		return /^\/[A-Za-z]:\//.test(t) && (t = t.slice(1)), e.host && (t = `//${e.host}${t}`), t;
	} catch {}
	let r = String(t.getData?.("text/plain") || "").trim();
	return /^(?:[A-Za-z]:[\\/]|\/)/.test(r) ? r : "";
}
function De(e) {
	let t = e.dataTransfer;
	if (!t) return "";
	let n = t.items?.[0];
	return String(n?.webkitGetAsEntry?.()?.name || t.files?.[0]?.name || "");
}
function Oe() {
	return /* @__PURE__ */ (0, P.jsx)("svg", {
		width: "14",
		height: "14",
		viewBox: "0 0 16 16",
		fill: "none",
		"aria-hidden": "true",
		children: /* @__PURE__ */ (0, P.jsx)("path", {
			d: "M1.8 4.2A1.4 1.4 0 0 1 3.2 2.8h3l1.3 1.4h5.3a1.4 1.4 0 0 1 1.4 1.4v6.2a1.4 1.4 0 0 1-1.4 1.4H3.2a1.4 1.4 0 0 1-1.4-1.4V4.2Z",
			stroke: "currentColor",
			strokeWidth: "1.35",
			strokeLinejoin: "round"
		})
	});
}
function ke() {
	return /* @__PURE__ */ (0, P.jsxs)("svg", {
		width: "14",
		height: "14",
		viewBox: "0 0 16 16",
		fill: "none",
		"aria-hidden": "true",
		children: [/* @__PURE__ */ (0, P.jsx)("circle", {
			cx: "8",
			cy: "8",
			r: "5.5",
			stroke: "currentColor",
			strokeWidth: "1.35"
		}), /* @__PURE__ */ (0, P.jsx)("path", {
			d: "M8 5v3l2 1.2",
			stroke: "currentColor",
			strokeWidth: "1.35",
			strokeLinecap: "round",
			strokeLinejoin: "round"
		})]
	});
}
function Ae(e) {
	let t = e.archivedAt ? `Archiviert ${de(e.archivedAt)}` : "Archivdatum unbekannt", n = e.expiresAt || e.purgeAfter, r = n ? `löscht ${de(n)}` : "keine Löschfrist", i = n && Number.isFinite(Number(e.daysLeft)) ? `${e.daysLeft} T` : "";
	return {
		title: `${t} · ${r}${i ? ` · ${i}` : ""}`,
		sub: `${t} · ${r}${i ? ` · ${i}` : ""}`
	};
}
function je({ store: e }) {
	let { sessions: t, jobs: n, workspaces: r, selectedSessionId: i, selectedWorkspace: a, projectLabel: o, connection: s, qualityTier: c } = x(e, (e) => ({
		sessions: e.sessions || [],
		jobs: e.status?.jobs || [],
		workspaces: e.workspaces || [],
		selectedSessionId: e.selectedSessionId || "",
		selectedWorkspace: e.selectedWorkspace || "",
		projectLabel: e.projectLabel || "",
		connection: e.connection || { state: "reconnecting" },
		qualityTier: e.qualityTier || "full"
	})), l = (0, _.useMemo)(() => {
		let e = [], n = /* @__PURE__ */ new Set();
		for (let t of r) {
			let r = `ws:${t.id}`;
			n.has(r) || (n.add(r), e.push({
				key: r,
				kind: "workspace",
				id: t.id,
				label: t.label || t.id,
				meta: t.available ? t.readOnly ? "read-only" : "schreibbar" : "inaktiv",
				active: a === t.id,
				source: t.source || "env",
				removable: !!t.removable,
				disabled: t.available === !1,
				reason: t.reason || ""
			}));
		}
		for (let r of t) {
			let t = String(r.project || "").trim();
			if (!t) continue;
			let i = `proj:${t.toLowerCase()}`;
			n.has(i) || (n.add(i), e.push({
				key: i,
				kind: "project",
				id: t,
				label: t,
				meta: r.workspace || "/project",
				active: o.toLowerCase() === t.toLowerCase() && !a
			}));
		}
		return e.length || e.push({
			key: "default-project",
			kind: "default",
			id: "",
			label: o || "Standard /project",
			meta: "lokal",
			active: !a
		}), e;
	}, [
		r,
		t,
		a,
		o
	]), u = (0, _.useMemo)(() => t.filter((e) => e.state === "active").slice(0, 8), [t]), d = (0, _.useMemo)(() => t.filter((e) => e.state !== "active"), [t]), [f, p] = (0, _.useState)(!1), [m, h] = (0, _.useState)(!1), [g, v] = (0, _.useState)({
		path: "",
		name: "",
		notice: ""
	});
	(0, _.useEffect)(() => {
		if (!a || !r.length) return;
		let t = r.find((e) => e.id === a);
		t && t.available !== !1 || e.setState({
			selectedWorkspace: "",
			projectLabel: ""
		});
	}, [
		r,
		a,
		e
	]);
	let y = (e = {}) => {
		v({
			path: e.path || "",
			name: e.name || "",
			notice: e.notice || ""
		}), h(!0);
	}, b = (e) => {
		e.preventDefault(), p(!1);
		let t = Ee(e), n = De(e);
		y({
			path: t,
			name: n,
			notice: t ? "Ordner erkannt. Prüfe Pfad und Modus und bestätige die Registrierung." : "Der Browser verrät beim Ziehen keinen absoluten Pfad. Wähle den Ordner im Baum; der Name ist bereits eingetragen."
		});
	}, S = (0, _.useMemo)(() => {
		let e = /* @__PURE__ */ new Set();
		for (let t of n) t.sessionId && (t.state === "running" || t.state === "waiting" || t.state === "queued") && e.add(t.sessionId);
		return e;
	}, [n]), C = () => {
		e.setMonitorTab("sessions"), requestAnimationFrame(() => {
			document.getElementById("chat-name")?.focus();
		});
	}, w = (n) => {
		if (!n.disabled) {
			if (n.kind === "workspace") {
				e.setState({ selectedWorkspace: n.id });
				let r = t.find((e) => e.workspace === n.id && e.state === "active");
				r && e.selectSession(r.id);
			} else if (n.kind === "project") {
				e.setState({
					projectLabel: n.id,
					selectedWorkspace: ""
				});
				let r = t.find((e) => String(e.project || "").trim().toLowerCase() === n.id.toLowerCase() && e.state === "active");
				r && e.selectSession(r.id);
			} else e.setState({ selectedWorkspace: "" });
		}
	}, T = s?.state || "reconnecting", E = T === "live" ? c === "full" ? 4 : 3 : T === "stale" ? 2 : 1;
	return /* @__PURE__ */ (0, P.jsxs)("aside", {
		className: "sidebar",
		"aria-label": "Workspace und Sessions",
		children: [
			/* @__PURE__ */ (0, P.jsxs)("div", {
				className: "sidebar-scroll",
				children: [
					/* @__PURE__ */ (0, P.jsxs)("div", {
						className: "sb-section",
						children: [
							/* @__PURE__ */ (0, P.jsxs)("div", {
								className: "sb-head",
								children: [/* @__PURE__ */ (0, P.jsx)("span", { children: "WERKSTATT" }), /* @__PURE__ */ (0, P.jsx)("button", {
									type: "button",
									className: "sb-plus",
									title: "Workspace hinzufügen",
									onClick: () => y(),
									children: "+"
								})]
							}),
							/* @__PURE__ */ (0, P.jsxs)("div", {
								className: "sb-drop" + (f ? " is-over" : ""),
								onDragOver: (e) => {
									e.preventDefault(), p(!0);
								},
								onDragLeave: () => p(!1),
								onDrop: b,
								onClick: () => y(),
								role: "button",
								tabIndex: 0,
								onKeyDown: (e) => {
									(e.key === "Enter" || e.key === " ") && (e.preventDefault(), y());
								},
								title: "Ordner hierher ziehen oder im Ordnerbaum wählen",
								children: [/* @__PURE__ */ (0, P.jsx)("span", {
									className: "sb-drop-icon",
									"aria-hidden": "true",
									children: "＋"
								}), /* @__PURE__ */ (0, P.jsx)("span", { children: "Workspace hinzufügen" })]
							}),
							/* @__PURE__ */ (0, P.jsx)("div", {
								className: "sb-list",
								children: l.map((t) => /* @__PURE__ */ (0, P.jsxs)("div", {
									className: "sb-item" + (t.active ? " is-active" : "") + (t.disabled ? " is-disabled" : ""),
									title: `${t.label} (${t.meta}${t.reason ? " · " + t.reason : ""})`,
									children: [/* @__PURE__ */ (0, P.jsxs)("button", {
										type: "button",
										className: "sb-main",
										disabled: t.disabled,
										"aria-disabled": t.disabled || void 0,
										onClick: () => w(t),
										children: [
											/* @__PURE__ */ (0, P.jsx)("span", {
												className: "sb-icon",
												children: /* @__PURE__ */ (0, P.jsx)(Oe, {})
											}),
											/* @__PURE__ */ (0, P.jsx)("span", {
												className: "sb-text",
												children: /* @__PURE__ */ (0, P.jsx)("span", {
													className: "sb-title",
													children: t.label
												})
											}),
											t.active ? /* @__PURE__ */ (0, P.jsx)("span", {
												className: "sb-spark",
												"aria-hidden": "true",
												children: "✦"
											}) : null
										]
									}), t.removable ? /* @__PURE__ */ (0, P.jsx)("span", {
										className: "sb-session-actions",
										children: /* @__PURE__ */ (0, P.jsx)("button", {
											type: "button",
											className: "sb-act is-danger",
											title: "Workspace aus der Registry entfernen (Ordner bleibt)",
											"aria-label": `${t.label} aus der Registry entfernen`,
											onClick: (n) => {
												n.stopPropagation(), e.removeWorkspace(t.id);
											},
											children: "×"
										})
									}) : null]
								}, t.key))
							})
						]
					}),
					/* @__PURE__ */ (0, P.jsx)(L, { store: e }),
					/* @__PURE__ */ (0, P.jsxs)("div", {
						className: "sb-section",
						children: [/* @__PURE__ */ (0, P.jsxs)("div", {
							className: "sb-head",
							children: [/* @__PURE__ */ (0, P.jsx)("span", { children: "KAPITEL" }), /* @__PURE__ */ (0, P.jsx)("button", {
								type: "button",
								className: "sb-plus",
								title: "Neue Session anlegen",
								onClick: C,
								children: "+"
							})]
						}), /* @__PURE__ */ (0, P.jsx)("div", {
							className: "sb-list",
							children: u.length ? u.map((t) => {
								let n = t.id === i, r = S.has(t.id), a = Number(t.jobs || 0);
								return /* @__PURE__ */ (0, P.jsxs)("div", {
									className: "sb-item sb-session" + (n ? " is-active" : "") + (r ? " is-live" : ""),
									children: [/* @__PURE__ */ (0, P.jsxs)("button", {
										type: "button",
										className: "sb-main",
										onClick: () => e.selectSession(t.id),
										title: `${t.name}${t.project ? " · " + t.project : ""}`,
										"aria-current": n ? "true" : void 0,
										children: [
											/* @__PURE__ */ (0, P.jsx)("span", {
												className: "sb-icon",
												children: /* @__PURE__ */ (0, P.jsx)(ke, {})
											}),
											/* @__PURE__ */ (0, P.jsxs)("span", {
												className: "sb-text",
												children: [/* @__PURE__ */ (0, P.jsx)("span", {
													className: "sb-title",
													children: t.name
												}), /* @__PURE__ */ (0, P.jsx)("span", {
													className: "sb-sub",
													children: a === 1 ? "1 Auftrag" : `${a} Aufträge`
												})]
											}),
											r ? /* @__PURE__ */ (0, P.jsxs)("span", {
												className: "sb-bars",
												"aria-hidden": "true",
												children: [
													/* @__PURE__ */ (0, P.jsx)("i", {}),
													/* @__PURE__ */ (0, P.jsx)("i", {}),
													/* @__PURE__ */ (0, P.jsx)("i", {})
												]
											}) : null
										]
									}), /* @__PURE__ */ (0, P.jsx)("span", {
										className: "sb-session-actions",
										children: /* @__PURE__ */ (0, P.jsx)("button", {
											type: "button",
											className: "sb-act",
											title: `Session archivieren (${t.retentionDays || 30} Tage wiederherstellbar)`,
											"aria-label": `${t.name} archivieren`,
											onClick: (n) => {
												n.stopPropagation(), e.archiveActiveSession(t.id);
											},
											children: "⌄"
										})
									})]
								}, t.id);
							}) : /* @__PURE__ */ (0, P.jsx)("div", {
								className: "sb-empty",
								children: "Keine aktive Session"
							})
						})]
					}),
					/* @__PURE__ */ (0, P.jsxs)("div", {
						className: "sb-section",
						children: [/* @__PURE__ */ (0, P.jsx)("div", {
							className: "sb-head",
							children: /* @__PURE__ */ (0, P.jsxs)("span", { children: ["CHRONIK", d.length ? ` · ${d.length}` : ""] })
						}), /* @__PURE__ */ (0, P.jsx)("div", {
							className: "sb-list",
							children: d.length ? d.map((t) => {
								let n = Ae(t);
								return /* @__PURE__ */ (0, P.jsxs)("div", {
									className: "sb-item sb-archiv" + (t.id === i ? " is-active" : ""),
									children: [/* @__PURE__ */ (0, P.jsxs)("button", {
										type: "button",
										className: "sb-main",
										onClick: () => e.selectSession(t.id),
										title: `${t.name} · ${n.title}`,
										"aria-current": t.id === i ? "true" : void 0,
										children: [/* @__PURE__ */ (0, P.jsx)("span", {
											className: "sb-icon",
											children: /* @__PURE__ */ (0, P.jsx)(ke, {})
										}), /* @__PURE__ */ (0, P.jsxs)("span", {
											className: "sb-text",
											children: [/* @__PURE__ */ (0, P.jsx)("span", {
												className: "sb-title",
												children: t.name
											}), /* @__PURE__ */ (0, P.jsx)("span", {
												className: "sb-sub",
												children: n.sub
											})]
										})]
									}), /* @__PURE__ */ (0, P.jsxs)("span", {
										className: "sb-session-actions",
										children: [/* @__PURE__ */ (0, P.jsx)("button", {
											type: "button",
											className: "sb-act",
											title: "Wiederherstellen",
											"aria-label": `${t.name} wiederherstellen`,
											onClick: (n) => {
												n.stopPropagation(), e.restoreArchivedSession(t.id);
											},
											children: "↺"
										}), /* @__PURE__ */ (0, P.jsx)("button", {
											type: "button",
											className: "sb-act is-danger",
											title: "Endgueltig loeschen (Workspace bleibt)",
											"aria-label": `${t.name} endgueltig loeschen`,
											onClick: (n) => {
												n.stopPropagation(), e.deleteArchivedSession(t.id);
											},
											children: "×"
										})]
									})]
								}, t.id);
							}) : /* @__PURE__ */ (0, P.jsx)("div", {
								className: "sb-empty",
								children: "Archiv leer"
							})
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, P.jsx)(we, {
				store: e,
				open: m,
				initialPath: g.path,
				initialName: g.name,
				notice: g.notice,
				onClose: () => h(!1)
			}),
			/* @__PURE__ */ (0, P.jsxs)("button", {
				type: "button",
				id: "sb-github-open",
				className: "sb-github",
				onClick: () => e.setState({ drawer: {
					open: !0,
					kind: "github",
					title: "GitHub",
					payload: null,
					returnToId: "sb-github-open"
				} }),
				title: "GitHub verbinden und Worktrees verwalten",
				children: [/* @__PURE__ */ (0, P.jsx)("span", {
					className: "sb-github-mark",
					"aria-hidden": "true",
					children: "⌥"
				}), "GitHub-Verbindung"]
			}),
			/* @__PURE__ */ (0, P.jsxs)("a", {
				className: "sb-github sb-klassik",
				href: "/klassik",
				children: [/* @__PURE__ */ (0, P.jsx)("span", {
					className: "sb-github-mark",
					"aria-hidden": "true",
					children: "K"
				}), "Klassik-Leitstand"]
			}),
			/* @__PURE__ */ (0, P.jsxs)("button", {
				type: "button",
				id: "sb-perf-open",
				className: "sb-status-card",
				"data-state": T,
				onClick: () => e.openPerfDossier("sb-perf-open"),
				title: "Leistung & Qualitätsstufen öffnen",
				children: [/* @__PURE__ */ (0, P.jsxs)("div", {
					className: "sb-status-left",
					children: [/* @__PURE__ */ (0, P.jsx)("span", {
						className: "sb-status-kicker",
						children: "Gilden-Puls"
					}), /* @__PURE__ */ (0, P.jsxs)("span", {
						className: "sb-status-val",
						children: [/* @__PURE__ */ (0, P.jsx)("i", {
							className: "sb-status-dot",
							"aria-hidden": "true"
						}), Te[T] || T]
					})]
				}), /* @__PURE__ */ (0, P.jsx)("div", {
					className: "sb-signal",
					"aria-hidden": "true",
					children: [
						1,
						2,
						3,
						4
					].map((e) => /* @__PURE__ */ (0, P.jsx)("span", { className: e <= E ? "on" : "" }, e))
				})]
			})
		]
	});
}
// factory/shared/domain.mjs
function Me(e) {
	return e?.status || e?.state || "queued";
}
function Ne(e) {
	let t = String(e || "");
	return t.startsWith("tool.") ? "tool" : t.startsWith("routing.") ? "routing" : t.startsWith("board.") ? "board" : t.startsWith("orchestrator.") ? "adjust" : t.startsWith("skill.") ? "skill" : t.startsWith("progression.") ? "progression" : t.startsWith("job.") || t.startsWith("llm.") ? "job" : "system";
}
Object.freeze({
	orchestrator: "Kuro",
	"department-manager": "Aoi",
	"team-lead": "Ren",
	thinker: "Sora",
	atomizer: "Mio",
	editor: "Yui",
	crosscheck: "Nao",
	"static-analyst": "Hana",
	"test-agent": "Rin"
});
function Pe(e) {
	return Me(e);
}
function Fe(e) {
	let t = String(e ?? ""), n = 0x811c9dc5;
	for (let e = 0; e < t.length; e += 1) n ^= t.charCodeAt(e), n = Math.imul(n, 16777619);
	return n >>> 0;
}
function R(e, t) {
	return !Array.isArray(e) || e.length === 0 ? "" : e[Fe(t) % e.length];
}
var Ie = Object.freeze({
	orchestrator: {
		title: "Gildenmeister",
		toolNoun: "Leitstab",
		roomVerb: "koordiniert"
	},
	"department-manager": {
		title: "Sektor-Vogt",
		toolNoun: "Sektor-Tafel",
		roomVerb: "steuert"
	},
	"team-lead": {
		title: "Taktik-Hauptmann",
		toolNoun: "Marschplan",
		roomVerb: "taktet"
	},
	thinker: {
		title: "Runen-Denker",
		toolNoun: "Architektur-Karte",
		roomVerb: "durchdenkt"
	},
	atomizer: {
		title: "Werkstück-Teiler",
		toolNoun: "Trennkeil",
		roomVerb: "schneidet"
	},
	editor: {
		title: "Code-Schmied",
		toolNoun: "Amboss",
		roomVerb: "schmiedet"
	},
	crosscheck: {
		title: "Prüf-Klinge",
		toolNoun: "Prüfmaß",
		roomVerb: "durchleuchtet"
	},
	"static-analyst": {
		title: "Siegel-Wächter",
		toolNoun: "Prüfsiegel",
		roomVerb: "prüft"
	},
	"test-agent": {
		title: "Prüf-Gefährte",
		toolNoun: "Prüfstand",
		roomVerb: "verifiziert"
	},
	"red-team": {
		title: "Schatten-Späher",
		toolNoun: "Schwachstellen-Linse",
		roomVerb: "sondiert"
	},
	harden: {
		title: "Bollwerk-Schmied",
		toolNoun: "Schutzwall",
		roomVerb: "härtet"
	},
	compress: {
		title: "Sieb-Meister",
		toolNoun: "Feinsieb",
		roomVerb: "verdichtet"
	},
	distill: {
		title: "Alchemist",
		toolNoun: "Destille",
		roomVerb: "destilliert"
	}
});
function Le(e) {
	let t = String(e || "").toLowerCase();
	return Ie[t] || {
		title: t || "Gefährte",
		toolNoun: "Werkbank",
		roomVerb: "bearbeitet"
	};
}
function Re(e = {}) {
	let t = e.payload && typeof e.payload == "object" ? e.payload : e, n = e.refs && typeof e.refs == "object" ? e.refs : e, r = String(e.type || ""), i = `${e.id ?? ""}|${e.t ?? ""}|${r}`, a = n.role || t.role || t.author || "", o = a ? Le(a).title : "", s = n.jobId || e.jobId || n.threadId || e.threadId || "", c = s ? `${s}  ` : "";
	if (r === "skill.activated") return c + `⚡ Fähigkeit aktiviert: ${t.skillName || "Skill"}${t.matchReason ? ` (${t.matchReason})` : ""}`;
	if (r.startsWith("skill.outjob.")) {
		if (t.summary) return c + t.summary;
		let e = t.skillName || t.sourceJobId || a;
		return c + R([
			`⚒ Skill-Schmiede Outjob für ${e}`,
			`⚒ Talentschmiede prüft Praxisfunde (${e})`,
			`⚒ Outjob feilt an der Fähigkeit (${e})`
		], i);
	}
	if (r.startsWith("skill.")) return t.summary ? c + t.summary : c + R([`${a || "Agent"} veredelt ‚${t.skillName || "Talent"}‘${t.level ? ` · Lv.${t.level}` : ""}`, `Talentbewegung bei ${a || "Gilde"}: ‚${t.skillName || "Talent"}‘`], i);
	if (r.startsWith("progression.")) return t.dialogue || t.summary ? c + (t.dialogue || t.summary) : c + R([`Erfahrungs-Update für ${t.agentName || a || "Gefährte"} (${t.xpDelta > 0 ? "+" : ""}${t.xpDelta || 0} XP)`, `Fortschritts-Eintrag: ${t.agentName || a || "Gefährte"}`], i);
	if (r.startsWith("routing.")) {
		let e = [
			t.von && t.nach ? `${t.von} → ${t.nach}` : t.provider || "Pfad",
			t.modell,
			t.grund || t.hinweis,
			t.status
		].filter(Boolean).join(" · ");
		return c + R([
			`Pfad-Wechsel: ${e}`,
			`Schlüssel-/Modellrouting: ${e}`,
			`Verbindungs-Signal: ${e}`
		], i);
	}
	if (r.startsWith("mission.")) {
		let n = [
			t.stage,
			t.bericht,
			t.hinweis,
			e.source || t.source
		].filter(Boolean).join(" · ");
		return c + R([
			`Missions-Takt: ${n || r}`,
			`Etappe gemeldet: ${n || r}`,
			`Fortschritt im Auftrag: ${n || r}`
		], i);
	}
	if (r === "llm.request") {
		let e = t.modell || t.model || "";
		return c + R([
			`${o || "Gefährte"} befragt Modell${e ? ` (${e})` : ""}`,
			`Denkanstoß an ${e || "Modell"} durch ${a || "Agent"}`,
			`Modellanfrage läuft${e ? ` · ${e}` : ""}`
		], i);
	}
	if (r === "llm.response" || r === "llm.done") return c + R([`Antwort eingetroffen für ${a || "Agent"}`, `Modell liefert Resultat an ${o || a || "Werkbank"}`], i);
	if (r.startsWith("tool.")) {
		let e = t.werkzeug || t.tool || t.art || "Werkzeug";
		return c + R([
			`${a || "Agent"} greift zu ${e}`,
			`Werkzeug-Einsatz: ${e}${a ? ` (${a})` : ""}`,
			`Klingenschlag mit ${e}`
		], i);
	}
	if (r === "job.queued" || r === "job.added") return c + R([
		`Neuer Auftrag für ${a || "Gilde"} eingereiht`,
		`Arbeitsauftrag an ${o || a || "Werkbank"} übergeben`,
		`Aufnahme in die Schmiede (${a || "offen"})`
	], i);
	if (r === "job.end" || r === "job.finished") {
		let e = t.exit;
		return e === 0 ? c + R([
			`${o || a || "Gefährte"} meldet sauberen Abschluss (Exit 0)`,
			`Werkstück fertiggestellt durch ${a || "Agent"} (Exit 0)`,
			`Auftrag rund abgeschlossen (${a || "Agent"} · Exit 0)`
		], i) : c + R([`${o || a || "Agent"} bricht mit Exit ${e ?? "?"} ab`, `Lauf beendet: ${t.status || "Fehler"} (Exit ${e ?? "?"})`], i);
	}
	if (r.startsWith("board.")) {
		let e = t.author || t.role || n.role || "Team";
		if (r === "board.post") return c + R([`${e} eröffnet eine Frage im Forum`, `Neuer Forums-Faden von ${e}`], i);
		if (r === "board.seen" || r === "board.fetch") return c + R([`${e} liest den Forums-Ping`, `${e} holt Rückfrage ab`], i);
		if (r === "board.answered" || r === "board.comment") return c + R([`${e} antwortet im Forum`, `Rückmeldung von ${e} eingegangen`], i);
	}
	return r === "daemon.recover" || r === "daemon.start" || r === "http.listen" ? c + R([
		"Schmiede-Daemon synchronisiert und einsatzbereit",
		"Leitstand lauscht am Takt — Werkbänke bereit",
		"Daemon-Wache hochgefahren"
	], i) : r === "capabilities.sync" ? c + R(["Fähigkeits- & Modellregister abgeglichen", "Werkzeug- und Rollenprofil synchronisiert"], i) : r === "job.start" || r === "job.claim" ? c + R([`${o || a || "Gefährte"} nimmt Arbeit am ${Le(a).toolNoun} auf`, `Lauf gestartet für ${a || "Agent"}`], i) : c + (t.werkzeug || t.art || t.status || n.role || t.role || t.author || t.hinweis || "");
}
function ze({ activeJob: e = null, latestEvent: t = null, recentCompleted: n = null, actorName: r = "", phaseLabel: i = "", taskShort: a = "", nowMs: o = 0 } = {}) {
	let s = Math.floor((o || 0) / 45e3);
	if (e) {
		let t = e.role || "", n = Le(t), o = r || t, s = a || e.state, c = i || R([
			"Im Takt",
			"Am Werk",
			"Wacht"
		], `${e.id}|tag`);
		return {
			tagText: c,
			summary: R([
				`${o} ${n.roomVerb}: ${s}`,
				`${o} am ${n.toolNoun} — ${s}`,
				`${c}: ${o} · ${s}`
			], `${e.id}|${e.state}|${s}`)
		};
	}
	if (t) {
		let e = String(t.type || ""), n = Re(t).replace(/^[a-z0-9_-]+\s{2}/i, "").trim(), i = String(r || "").trim(), a = i && n.toLowerCase().startsWith(i.toLowerCase()), o = n ? i && !a && n.toLowerCase() !== i.toLowerCase() ? `${i} · ${n}` : n : `${i ? `${i} · ` : ""}${e}`;
		return {
			tagText: e.startsWith("llm.") ? "Stimme" : e.startsWith("tool.") ? t.werkzeug || t.payload?.werkzeug || "Klinge" : e.startsWith("routing.") ? "Pfad" : e.startsWith("skill.") ? "Talent" : e.startsWith("progression.") ? "Erfahrung" : "Impuls",
			summary: o
		};
	}
	if (n) {
		let e = r || n.role || "Gilde";
		return {
			tagText: n.exit === 0 ? "Vollendet" : "Geprüft",
			summary: R([`${e} legte ab: ${a || "Auftrag"}`, `Zuletzt am Amboss (${e}): ${a || "Auftrag"}`], `${n.id}|done`)
		};
	}
	return {
		tagText: R([
			"Wacht",
			"Ruht",
			"Bereit"
		], `idle-tag|${s}`),
		summary: R([
			"Gilde bereit — Wache am Feuer",
			"Werkbänke geordnet — wartet auf den nächsten Funken",
			"Ruhige Halle — die Schmiede hält den Takt bereit",
			"Alle Plätze aufmerksam — bereit für neue Aufträge"
		], `idle-sum|${s}`)
	};
}
// factory/ui/characters.js
var Be = {
	orchestrator: "KR",
	"department-manager": "AO"
};
function Ve(e) {
	let t = String(e || ""), n = t.replace(/[^a-z0-9]/gi, "");
	return {
		role: t,
		name: se(t),
		glyph: Be[t] || (n.slice(0, 2) || "??").toUpperCase(),
		accent: oe(t),
		portrait: ae(t)
	};
}
// factory/ui/graph-geometry.js
var He = 1060, Ue = {
	dx: 800,
	dy: 280
}, We = {
	px: 975,
	py: 280
}, Ge = [
	{
		x: 300,
		y: 130
	},
	{
		x: 470,
		y: 120
	},
	{
		x: 640,
		y: 168
	},
	{
		x: 330,
		y: 390
	},
	{
		x: 500,
		y: 420
	},
	{
		x: 660,
		y: 380
	}
];
function Ke(e, t) {
	return t || e > .9 ? "bad" : e > .6 ? "warm" : "signal";
}
function qe(e) {
	return 1.4 + Math.min(6, Math.max(0, Math.log10((e || 0) + 10) - .6));
}
function Je(e, t = 26) {
	let n = String(e || "").replace(/\s+/g, " ").trim();
	return n ? n.length > t ? n.slice(0, t - 1).trimEnd() + "…" : n : "";
}
var Ye = /* @__PURE__ */ new Set([
	"orchestrator",
	"department-manager",
	"team-lead"
]), Xe = /* @__PURE__ */ new Set([
	"crosscheck",
	"test-agent",
	"static-analyst",
	"reviewer",
	"auditor"
]);
function Ze(e) {
	let t = 0x811c9dc5, n = String(e || "");
	for (let e = 0; e < n.length; e += 1) t ^= n.charCodeAt(e), t = Math.imul(t, 16777619);
	return t >>> 0;
}
function Qe({ nodes: e = [], jobs: t = [], pairs: n = /* @__PURE__ */ new Map(), runningRoles: r = /* @__PURE__ */ new Set(), pingState: i = /* @__PURE__ */ new Map(), roleOfJob: a = /* @__PURE__ */ new Map(), nodeOfRole: o = /* @__PURE__ */ new Map() } = {}) {
	let s = /* @__PURE__ */ new Map(), c = /* @__PURE__ */ new Map(), l = /* @__PURE__ */ new Map();
	if (!e.length) return {
		posOf: s,
		nodeTiers: c,
		nodeColumns: l,
		hierarchyActive: !1
	};
	let u = new Map(t.map((e) => [e.id, e])), d = /* @__PURE__ */ new Map(), f = /* @__PURE__ */ new Map(), p = !1;
	for (let e of t) {
		if (!e?.parentId || !e.role) continue;
		let t = a.get(e.parentId) || u.get(e.parentId)?.role;
		t && t !== e.role && o.has(t) && o.has(e.role) && (p = !0, d.has(t) || d.set(t, /* @__PURE__ */ new Set()), d.get(t).add(e.role), f.has(e.role) || f.set(e.role, /* @__PURE__ */ new Set()), f.get(e.role).add(t));
	}
	let m = /* @__PURE__ */ new Map();
	for (let t of e) (Ye.has(t.role) || d.has(t.role) && !f.has(t.role)) && m.set(t.role, 1);
	for (let t = 0; t < Math.min(6, e.length); t += 1) for (let [e, t] of d) {
		let n = m.get(e) || 1;
		for (let e of t) {
			let t = Math.min(3, n + 1);
			t > (m.get(e) || 0) && m.set(e, t);
		}
	}
	for (let t of e) {
		let e = m.get(t.role) || (Ye.has(t.role) ? 1 : Xe.has(t.role) ? 3 : 2);
		c.set(t.id, e);
	}
	let h = t.filter((e) => [
		"queued",
		"running",
		"waiting"
	].includes(String(e.state || ""))).length, g = !!(n && n.size);
	if (!p && h <= 1 && !g && t.length <= 1) return e.forEach((e, t) => {
		let n = Ge[t % Ge.length];
		s.set(e.id, {
			x: n.x,
			y: n.y
		}), l.set(e.id, t % 3 + 1);
	}), {
		posOf: s,
		nodeTiers: c,
		nodeColumns: l,
		hierarchyActive: !1
	};
	let _ = [
		266,
		458,
		644
	], v = [
		[],
		[],
		[]
	], y = [];
	for (let t of e) {
		let e = c.get(t.id) || 2, n = Math.max(0, Math.min(2, e - 1));
		v[n].length < 3 ? v[n].push(t) : y.push({
			node: t,
			preferredLane: n
		});
	}
	for (let e of y) {
		let t = [
			0,
			1,
			2
		].filter((e) => v[e].length < 3).sort((t, n) => Math.abs(t - e.preferredLane) - Math.abs(n - e.preferredLane) || v[t].length - v[n].length || t - n)[0];
		t !== void 0 && v[t].push(e.node);
	}
	for (let e = 0; e < v.length; e += 1) {
		let t = v[e], n = t.length === 1 ? [280] : t.length === 2 ? [180, 380] : [
			112,
			280,
			420
		];
		t.forEach((t, a) => {
			let o = Ze(t.id + ":" + t.role), c = r.has(t.role) ? 9 : i.get(t.role) === "open" ? -7 : 0, u = (o % 5 - 2) * 1.25, d = (Math.floor(o / 5) % 7 - 3) * 1.5;
			s.set(t.id, {
				x: Math.round(_[e] + c + u),
				y: Math.round(n[a] + d)
			}), l.set(t.id, e + 1);
		});
	}
	return {
		posOf: s,
		nodeTiers: c,
		nodeColumns: l,
		hierarchyActive: p || new Set(c.values()).size > 1
	};
}
Object.freeze([
	{
		id: "queued",
		label: "eingereiht",
		order: 0
	},
	{
		id: "running",
		label: "laeuft",
		order: 1
	},
	{
		id: "waiting",
		label: "wartet",
		order: 2
	},
	{
		id: "verifying",
		label: "pruefung",
		order: 3
	},
	{
		id: "terminal",
		label: "abgeschlossen",
		order: 4
	}
]);
function $e(e) {
	if (!e || typeof e != "object") return {
		id: "queued",
		label: "eingereiht",
		order: 0,
		outcome: "unknown"
	};
	let t = String(e.state || "queued"), n = String(e.status || "");
	return t === "queued" ? {
		id: "queued",
		label: "eingereiht",
		order: 0,
		outcome: "pending"
	} : t === "waiting" ? {
		id: "waiting",
		label: "wartet",
		order: 2,
		outcome: "waiting"
	} : t === "running" ? e.cancelRequested || n === "verifying" || n === "retrying" ? {
		id: "verifying",
		label: "pruefung",
		order: 3,
		outcome: e.cancelRequested ? "cancelling" : n
	} : {
		id: "running",
		label: "laeuft",
		order: 1,
		outcome: "active"
	} : t === "complete" && Number(e.exit) === 0 ? {
		id: "terminal",
		label: n === "complete_with_errors" ? "abgeschlossen (warnung)" : "fertig",
		order: 4,
		outcome: n === "complete_with_errors" ? "warn" : "complete"
	} : t === "cancelled" || Number(e.exit) === 98 ? {
		id: "terminal",
		label: "abgebrochen",
		order: 4,
		outcome: "cancelled"
	} : t === "blocked" || Number(e.exit) === 96 ? {
		id: "terminal",
		label: "blockiert",
		order: 4,
		outcome: "blocked"
	} : {
		id: "terminal",
		label: "gescheitert",
		order: 4,
		outcome: "failed"
	};
}
function et(e = []) {
	let t = {
		queued: 0,
		running: 0,
		waiting: 0,
		verifying: 0,
		terminal: 0
	};
	for (let n of e || []) {
		let e = $e(n);
		t[e.id] = (t[e.id] || 0) + 1;
	}
	return t;
}
// factory/ui/progression.js
function tt(e = null) {
	let t = /* @__PURE__ */ new Map(), n = /* @__PURE__ */ new Map();
	if (!e || typeof e != "object") return {
		byAgent: t,
		byRole: n,
		swarm: null,
		calibration: null,
		recentImpulses: []
	};
	for (let [n, r] of Object.entries(e.agents || {})) t.set(n, r);
	for (let [t, r] of Object.entries(e.roles || {})) n.set(t, r);
	return {
		byAgent: t,
		byRole: n,
		swarm: e.swarm || null,
		calibration: e.calibration || null,
		recentImpulses: Array.isArray(e.recentImpulses) ? e.recentImpulses : [],
		recentActivations: Array.isArray(e.recentActivations) ? e.recentActivations : []
	};
}
function nt(e = null) {
	let t = [
		"arc-pulse",
		"ember-burst",
		"crystal-orbit",
		"prism-wave",
		"rune-flash",
		"void-ripple"
	], n = [
		"ring",
		"hex",
		"star",
		"wave",
		"spark",
		"shield"
	], r = [
		"dashed",
		"dotted",
		"solid",
		"orbit"
	], i = e && typeof e == "object" ? e : {}, a = (e) => /^#[0-9a-f]{6}$/i.test(String(e || ""));
	return {
		preset: t.includes(i.preset) ? i.preset : "crystal-orbit",
		auraShape: n.includes(i.auraShape) ? i.auraShape : "ring",
		trailStyle: r.includes(i.trailStyle) ? i.trailStyle : "orbit",
		primaryColor: a(i.primaryColor) ? String(i.primaryColor) : "#38bdf8",
		secondaryColor: a(i.secondaryColor) ? String(i.secondaryColor) : "#a855f7",
		durationMs: Math.max(700, Math.min(4500, Number(i.durationMs) || 1700)),
		particleCount: Math.max(2, Math.min(8, Number(i.particleCount) || 4)),
		intensity: Math.max(1, Math.min(3, Number(i.intensity) || 2)),
		label: String(i.label || "Skill-Aura").slice(0, 32)
	};
}
function rt(e, t, n, r = 46) {
	if (e === "hex") return Array.from({ length: 6 }, (e, i) => {
		let a = Math.PI / 3 * i - Math.PI / 6;
		return `${i === 0 ? "M" : "L"} ${(t + Math.cos(a) * r).toFixed(1)} ${(n + Math.sin(a) * r).toFixed(1)}`;
	}).join(" ") + " Z";
	if (e === "star") return Array.from({ length: 12 }, (e, i) => {
		let a = i % 2 == 0 ? r + 4 : r - 7, o = Math.PI / 6 * i - Math.PI / 2;
		return `${i === 0 ? "M" : "L"} ${(t + Math.cos(o) * a).toFixed(1)} ${(n + Math.sin(o) * a).toFixed(1)}`;
	}).join(" ") + " Z";
	if (e === "shield") {
		let e = r * .86, i = r * .96;
		return `M ${t} ${(n - i).toFixed(1)} L ${(t + e).toFixed(1)} ${(n - i * .45).toFixed(1)} L ${(t + e * .78).toFixed(1)} ${(n + i * .55).toFixed(1)} L ${t} ${(n + i).toFixed(1)} L ${(t - e * .78).toFixed(1)} ${(n + i * .55).toFixed(1)} L ${(t - e).toFixed(1)} ${(n - i * .45).toFixed(1)} Z`;
	}
	return e === "spark" ? Array.from({ length: 8 }, (e, i) => {
		let a = i % 2 == 0 ? r + 6 : r - 11, o = Math.PI / 4 * i;
		return `${i === 0 ? "M" : "L"} ${(t + Math.cos(o) * a).toFixed(1)} ${(n + Math.sin(o) * a).toFixed(1)}`;
	}).join(" ") + " Z" : "";
}
function it(e = null, t = []) {
	let n = e?.swarm || {}, r = (t || []).filter((e) => e.jobsTotal > 0 || e.xp > 0);
	return {
		totalXp: Number(n.totalXp || 0),
		avgLevel: Number(n.avgLevel || 1),
		cleanJobs: Number(n.cleanJobs || 0),
		receiptChains: Number(n.receiptChains || 0),
		missionStages: Number(n.missionStages || 0),
		failedExperiences: Number(n.failedExperiences || 0),
		activeRoles: Number(n.activeRoles || r.length),
		skillsCount: Number(n.skillsCount || 0),
		secretPowers: Number(n.secretPowers || 0),
		fusionReadyAgents: Number(n.fusionReadyAgents || 0),
		calibrationBasis: e?.calibration?.basis || "default_baseline",
		thresholds: e?.calibration?.thresholds || [
			0,
			40,
			140,
			320
		]
	};
}
// factory/ui/swarm-health.js
var at = Object.freeze([
	{
		id: "running",
		label: "schmiedet",
		color: "var(--signal)",
		hex: "#d7ff3f",
		cadence: "fast",
		order: 0
	},
	{
		id: "verifying",
		label: "wägt ab",
		color: "var(--sky)",
		hex: "#78c8ff",
		cadence: "medium",
		order: 1
	},
	{
		id: "waiting",
		label: "harrt",
		color: "var(--warn)",
		hex: "#ffb84d",
		cadence: "steady",
		order: 2
	},
	{
		id: "failed",
		label: "gescheitert",
		color: "var(--bad)",
		hex: "#ff6259",
		cadence: "urgent",
		order: 3
	},
	{
		id: "healthy",
		label: "gestärkt",
		color: "var(--mint)",
		hex: "#6ef7c8",
		cadence: "calm",
		order: 4
	},
	{
		id: "idle",
		label: "ruht",
		color: "var(--dim)",
		hex: "#a19280",
		cadence: "ambient",
		order: 5
	}
]), ot = new Map(at.map((e) => [e.id, e])), st = 12e4, ct = 3e4;
function lt(e) {
	let t = e?.finishedAt || e?.startedAt || e?.createdAt || 0, n = typeof t == "number" ? t : Date.parse(t);
	return Number.isFinite(n) ? n : 0;
}
function ut(e, t = []) {
	let n = String(e?.id || ""), r = String(e?.role || ""), i = n === `role-${r}`;
	return t.filter((e) => e ? e.agentId ? e.agentId === n || i && e.role === r : e.role === r : !1).sort((e, t) => lt(t) - lt(e));
}
function dt(e = {}, t = {}) {
	let n = String(e.role || ""), r = String(e.id || n || "agent"), i = Number(t.now || Date.now()), a = Array.isArray(t.jobs) ? t.jobs : [], o = t.currentJob || null, s = t.pingState instanceof Map ? t.pingState.get(n) : t.pingState?.[n] || null, c = t.runningRoles instanceof Set ? t.runningRoles : new Set(t.runningRoles || []), l = ut(e, a), u = !!(o && (o.agentId && o.agentId === r || !o.agentId && o.role === n || r === `role-${n}`)), d = l.find((e) => e.state === "running") || (u ? o : null), f = !(d || !a.some((e) => e && e.role === n && e.state === "running" && e.agentId && e.agentId !== r)), p = !!d || c.has(n) && !f, m = "idle", h = "bereit im Atelier";
	if (p) {
		let e = $e(d || { state: "running" });
		e.id === "verifying" ? (m = "verifying", h = e.outcome === "cancelling" ? "Abbruch wird geprüft" : `Auftrag in ${e.label}`) : (m = "running", h = d?.task ? `arbeitet: ${String(d.task).slice(0, 48)}` : "arbeitet an Auftrag");
	} else {
		let e = l[0] || null, t = lt(e), n = t > 0 ? Math.max(0, i - t) : 0, r = e ? $e(e) : null, a = !(!e || r?.id !== "terminal" || r.outcome !== "failed" && r.outcome !== "blocked" && r.outcome !== "warn"), o = l.some((e) => e.state === "waiting" || e.state === "queued");
		a && (!t || n < st) ? (m = "failed", h = r.outcome === "blocked" ? "Auftrag blockiert" : r.outcome === "warn" ? "Abschluss mit Warnungen" : `Auftrag fehlgeschlagen (Exit ${e.exit ?? "—"})`) : o || s === "open" ? (m = "waiting", h = s === "open" ? "offener Ping wartet auf Abruf" : "Auftrag wartet in Queue/Delegation") : s === "fetched" || s === "seen" ? (m = "verifying", h = s === "fetched" ? "Ping abgerufen, wird geprüft" : "Ping gelesen, Antwort offen") : e && r?.outcome === "complete" && (!t || n < ct) && (m = "healthy", h = "Auftrag sauber abgeschlossen");
	}
	let g = ot.get(m) || ot.get("idle");
	return {
		agentId: r,
		role: n,
		state: g.id,
		label: g.label,
		color: g.color,
		hex: g.hex,
		cadence: g.cadence,
		reason: h
	};
}
function ft(e = [], t = {}) {
	let n = {
		running: 0,
		verifying: 0,
		waiting: 0,
		failed: 0,
		healthy: 0,
		idle: 0,
		total: 0
	}, r = /* @__PURE__ */ new Map();
	for (let i of e || []) {
		if (!i?.id) continue;
		let e = dt(i, t);
		r.set(i.id, e), n[e.state] = (n[e.state] || 0) + 1, n.total += 1;
	}
	let i = t.connection?.state || "live", a = !!t.cooling, o = "nominal", s = "Stabil", c = "var(--mint)";
	i === "offline" || n.failed > 0 ? (o = "critical", s = n.failed > 0 ? `${n.failed} Fehler` : "Offline", c = "var(--bad)") : n.waiting > 0 || a || i === "stale" ? (o = "degraded", s = n.waiting > 0 ? `${n.waiting} wartet` : a ? "Cooldown" : "Veraltet", c = "var(--warn)") : (n.running > 0 || n.verifying > 0) && (o = "active", s = n.running > 0 ? `${n.running} aktiv` : `${n.verifying} prüft`, c = "var(--signal)");
	let l = 100;
	if (n.total > 0) {
		let e = n.failed * 35 + n.waiting * 12 + (a ? 10 : 0) + (i === "offline" ? 40 : i === "stale" ? 15 : 0);
		l = Math.max(0, Math.min(100, Math.round(100 - e / Math.max(1, n.total > 2 ? Math.sqrt(n.total) : 1))));
	} else i === "offline" && (l = 0);
	return {
		counts: n,
		byAgentId: r,
		overall: o,
		overallLabel: s,
		overallColor: c,
		score: l,
		states: at
	};
}
// factory/ui/l4-scene.js
function pt(e = {}, t = {}, n = { threads: [] }, r = {}, i = Date.now()) {
	let a = e && typeof e == "object" ? e : {}, o = t && typeof t == "object" ? t : {}, s = n && typeof n == "object" ? n : { threads: [] }, c = r?.connection || {
		state: "live",
		error: null
	}, l = a.baseUrlHost || a.provider?.host || "", u = a.jobs || [], d = o.keys || [], f = d.reduce((e, t) => e + t.rpm, 0), p = Math.max(1, d.reduce((e, t) => e + t.learnedLimit, 0)), m = f / p, h = d.some((e) => e.cooldownMs), g = (e) => !!e && (e.state === "running" || !!a.running && e.id === a.running), _ = u.find((e) => g(e) && e.id === a.running) || u.find(g) || null, v = u.find((e) => e.finishedAt && i - new Date(e.finishedAt).getTime() < 8e3) || null, y = !!_ || !!v, b = u.find((e) => e.tokens > 0) || u[0] || null, x = _ ? Math.round((_.promptChars || 0) / 4) : b?.tokens || 0, S = _ ? "~" : "", C = b?.completion || 0, w = {
		open: 4,
		fetched: 3,
		seen: 2,
		done: 1
	}, T = /* @__PURE__ */ new Set(), E = /* @__PURE__ */ new Map(), D = /* @__PURE__ */ new Map(), O = s.threads || [];
	for (let e of O) {
		let t = /* @__PURE__ */ new Set([
			e.author,
			...(e.comments || []).map((e) => e.author),
			...(e.pings || []).map((e) => e.role)
		]);
		t.delete("main"), t.delete(null), t.delete(void 0);
		for (let e of t) T.add(e);
		for (let t of e.pings || []) {
			let e = w[t.state] ? t.state : "done";
			(w[e] || 0) > (w[D.get(t.role)] || 0) && D.set(t.role, e);
		}
		let n = [...t];
		for (let t = 0; t < n.length; t++) for (let r = t + 1; r < n.length; r++) {
			let i = [n[t], n[r]].sort().join("|"), a = E.get(i) || {
				count: 0,
				state: "done",
				topic: ""
			};
			a.count += 1, !a.topic && e.title && (a.topic = Je(e.title, 22));
			for (let i of e.pings || []) {
				if (i.role !== n[t] && i.role !== n[r]) continue;
				let e = w[i.state] ? i.state : "done";
				w[e] > w[a.state] && (a.state = e);
			}
			E.set(i, a);
		}
	}
	let k = [.../* @__PURE__ */ new Set([
		...u.slice(0, 12).map((e) => e.role),
		...T,
		...a.dynamic || []
	])].slice(0, 6), A = (a.agents || []).filter((e) => e.state === "active"), ee = /* @__PURE__ */ new Set(), te = /* @__PURE__ */ new Set();
	for (let e of u) g(e) && (e.agentId && ee.add(e.agentId), e.role && te.add(e.role));
	let j = (e) => ee.has(e.id) ? 4 : te.has(e.role) ? 3 : D.get(e.role) === "open" ? 2 : +((e.jobs || 0) > 0), M = A.slice().sort((e, t) => j(t) - j(e) || (t.jobs || 0) - (e.jobs || 0) || (t.tokens || 0) - (e.tokens || 0) || String(e.id).localeCompare(String(t.id))).slice(0, 6), N = new Set(M.map((e) => e.role));
	for (let e of te) N.has(e) || (M.unshift({
		id: "role-" + e,
		role: e,
		owner: "main",
		jobs: 0,
		tokens: 0,
		state: "active"
	}), N.add(e));
	if (M.length > 6 && (M.length = 6), !M.length) for (let e of k) M.push({
		id: "role-" + e,
		role: e,
		owner: "main",
		jobs: 0,
		tokens: 0,
		state: "declared"
	});
	let ne = /* @__PURE__ */ new Map();
	for (let e of M) ne.has(e.role) || ne.set(e.role, e.id);
	let re = new Map(u.map((e) => [e.id, e.role])), ie = Qe({
		nodes: M,
		jobs: u,
		pairs: E,
		runningRoles: te,
		pingState: D,
		roleOfJob: re,
		nodeOfRole: ne
	}), ae = ie.posOf, oe = ie.nodeTiers, se = ie.hierarchyActive, ce = [], le = /* @__PURE__ */ new Set();
	for (let e of u) {
		if (!e.parentId) continue;
		let t = re.get(e.parentId);
		if (!t) continue;
		let n = ne.get(t), r = ne.get(e.role);
		if (!n || !r || n === r) continue;
		let i = t + ">" + e.role;
		if (le.has(i)) continue;
		le.add(i);
		let a = ae.get(n), o = ae.get(r);
		a && o && ce.push({
			id: e.id,
			parentId: e.parentId,
			fromId: n,
			toId: r,
			parentRole: t,
			childRole: e.role,
			fromPos: a,
			toPos: o,
			task: Je(e.task, 24),
			state: e.state || "queued",
			isLive: e.state === "running" || e.state === "waiting" || e.state === "queued"
		});
	}
	let ue = O.filter((e) => e.author === "main").length + O.reduce((e, t) => e + (t.comments || []).filter((e) => e.author === "main").length, 0), de = Ke(m, h), fe = de === "bad" ? "var(--bad)" : de === "warm" ? "var(--warn)" : "var(--signal)", pe = qe(x), me = qe(C), he = (m > .75 ? .9 : 1.6) + "s", P = tt(r?.progression || null), F = it(r?.progression || null, r?.teamSlots || []), I = ft(M, {
		jobs: u,
		currentJob: _,
		pingState: D,
		runningRoles: te,
		now: i,
		connection: c,
		cooling: h
	}), ge = a.missions?.current || null, _e = _?.agentId || (_?.role ? ne.get(_.role) : null), ve = _e ? ae.get(_e) : null, ye = ve ? {
		nx: Number((ve.x / He).toFixed(3)),
		ny: Number((1 - ve.y / 560).toFixed(3))
	} : {
		nx: .48,
		ny: .52
	};
	return {
		now: i,
		host: l,
		jobs: u,
		keys: d,
		threads: O,
		totalRpm: f,
		limit: p,
		ratio: m,
		cooling: h,
		color: de,
		stroke: fe,
		dur: he,
		upW: pe,
		downW: me,
		upTok: x,
		upEst: S,
		downTok: C,
		live: y,
		currentJob: _,
		recentJob: v,
		activeAgents: A,
		nodes: M,
		pairs: E,
		pingState: D,
		runningRoles: te,
		posOf: ae,
		nodeTiers: oe,
		hierarchyActive: se,
		delegations: ce,
		mission: ge,
		nodeOfRole: ne,
		roleOfJob: re,
		mainPosts: ue,
		provider: a.provider || null,
		routingStrategy: o.strategy || "spread",
		activeModel: o.activeModel || a.modell || a.provider?.model || "",
		providersCount: Array.isArray(o.providers) ? o.providers.length : 1,
		focusPoint: ye,
		running: a.running || null,
		dynamic: a.dynamic || [],
		dx: Ue.dx,
		dy: Ue.dy,
		px: We.px,
		py: We.py,
		connection: c,
		progression: P,
		swarmProgress: F,
		swarmHealth: I,
		recentEvents: Array.isArray(r?.recentEvents) ? r.recentEvents : []
	};
}
function mt(e) {
	if (!e) return "var(--dim)";
	if (e.cooldownMs > 0) return "var(--bad)";
	let t = Number(e.rpm || 0) / Math.max(1, Number(e.learnedLimit || 1));
	return t > .85 ? "var(--bad)" : t > .6 ? "var(--warn)" : Number(e.inflight || 0) > 0 ? "var(--signal)" : "var(--mint)";
}
function ht(e) {
	if (!e) return {
		regret: "n/a",
		rejects: "n/a",
		loss: "n/a",
		worstLevel: "unknown"
	};
	let t = (e) => !Number(e?.samples || 0) || e?.value === null || e?.value === void 0 ? "n/a" : `${(Number(e.value) * 100).toFixed(1)}%`, n = [
		e.routeRegret?.level,
		e.contractRejectRate?.level,
		e.contextLossRate?.level
	], r = n.includes("fail") ? "fail" : n.includes("escalate") || n.includes("warn") ? "warn" : n.includes("ok") ? "ok" : "unknown";
	return {
		regret: t(e.routeRegret),
		rejects: t(e.contractRejectRate),
		loss: t(e.contextLossRate),
		worstLevel: r
	};
}
function gt(e = {}, t = {}, n = [], { now: r = Date.now(), compact: i = !1 } = {}) {
	let a = e && typeof e == "object" ? e : {}, o = t && typeof t == "object" ? t : {}, s = Array.isArray(a.keys) ? a.keys : [], c = Array.isArray(a.providers) ? a.providers : [], l = a.strategy ? String(a.strategy) : "unknown", u = String(a.provider || o.provider?.id || c.find((e) => e.active)?.id || "default"), d = String(a.activeModel || o.modell || o.provider?.model || "—"), f = ht(a.metrics || null), p = Array.isArray(o.jobs) ? o.jobs : [], m = p.find((e) => e.state === "running" || o.running && e.id === o.running) || null, h = p.find((e) => e.finishedAt && r - new Date(e.finishedAt).getTime() < 6e3) || null, g = o.missions?.current || null, _ = c.length ? c.slice(0, i ? 3 : 4) : [{
		id: u,
		name: o.provider?.name || u,
		free: !1,
		auth: "key",
		active: !0,
		defaultModel: d,
		keyCount: s.length,
		capacity: s.reduce((e, t) => e + Number(t.learnedLimit || 0), 0),
		models: d && d !== "—" ? [{
			id: d,
			weight: 1,
			free: !1,
			contextWindow: 128e3
		}] : []
	}], v = s.reduce((e, t) => e + Number(t.rpm || 0), 0), y = s.reduce((e, t) => e + Number(t.tpm || 0), 0), b = Math.max(1, s.reduce((e, t) => e + Number(t.learnedLimit || 0), 0)), x = s.reduce((e, t) => e + Number(t.inflight || 0), 0), S = s.filter((e) => Number(e.cooldownMs || 0) > 0).length, C = !!(m || h || x > 0), w = {
		id: "classifier",
		kind: "classifier",
		x: 112,
		y: 195,
		w: 176,
		h: 112,
		title: m ? Je(m.role, 18) : g?.scope || "Wache am Tor",
		subtitle: m ? Je(m.task || "Auftrag aktiv", 24) : g?.goal ? Je(g.goal, 24) : "Lauscht auf nächste Queste",
		meta: m ? `${Math.max(1, Math.round((m.promptChars || 0) / 4))} Kraft · aktiv` : `${p.length} letzte Taten`,
		active: !!m,
		color: m ? "var(--signal)" : "var(--sky)"
	}, T = {
		id: "gate",
		kind: "gate",
		x: 332,
		y: 195,
		w: 184,
		h: 126,
		title: l === "pinned" ? "Pfad: Gebunden" : l === "spread" ? "Pfad: Verteilt" : "Policy-Gate",
		subtitle: `Reue ${f.regret} · Abwehr ${f.rejects}`,
		meta: `Verlust ${f.loss} · ${_.length} Hallen`,
		active: C,
		color: f.worstLevel === "fail" ? "var(--bad)" : f.worstLevel === "warn" ? "var(--warn)" : C ? "var(--signal)" : "var(--mint)"
	}, E = _.length <= 1 ? 0 : Math.min(96, 268 / Math.max(1, _.length - 1)), D = 195 - (_.length - 1) * E / 2, O = _.map((e, t) => {
		let n = Array.isArray(e.models) ? e.models : [], r = n.slice(0, i ? 2 : 3), a = !!(e.active || e.id === u || m?.provider && m.provider === e.id), o = Math.round(D + t * E);
		return {
			id: `provider:${e.id}`,
			providerId: e.id,
			kind: "provider",
			x: 576,
			y: o,
			w: 214,
			h: Math.max(76, Math.min(104, 54 + r.length * 14)),
			title: Je(e.name || e.id, 22),
			subtitle: Je(e.defaultModel || d, 26),
			models: r,
			totalModels: n.length,
			free: !!e.free,
			capacity: Number(e.capacity || 0),
			keyCount: Number(e.keyCount || (a ? s.length : 0)),
			active: a,
			hot: a && C,
			color: a ? C ? "var(--signal)" : "var(--sky)" : "var(--dim)"
		};
	}), k = s.slice(0, i ? 4 : 6), A = k.length <= 1 ? 0 : Math.min(66, 292 / Math.max(1, k.length - 1)), ee = 195 - (k.length - 1) * A / 2, te = k.map((e, t) => {
		let n = Number(e.rpm || 0) / Math.max(1, Number(e.learnedLimit || 1)), r = !!(e.inflight > 0 || m && m.key === e.key), i = Math.round(ee + t * A);
		return {
			id: `key:${e.key}`,
			keyId: e.key,
			kind: "key",
			x: 848,
			y: i,
			w: 196,
			h: 54,
			title: Je(e.key, 20),
			subtitle: `Atem ${e.rpm || 0}/${e.learnedLimit || 0} · ${e.latency || 0} ms`,
			meta: e.cooldownMs > 0 ? `Ruhezeit ${Math.round(e.cooldownMs / 1e3)}s` : `Fluss ${e.tpm || 0} · rein ${e.ok || 0}/fehl ${e.err || 0}`,
			ratio: Math.max(0, Math.min(1, n)),
			inflight: Number(e.inflight || 0),
			cooldownMs: Number(e.cooldownMs || 0),
			latency: Number(e.latency || 0),
			rpm: Number(e.rpm || 0),
			learnedLimit: Number(e.learnedLimit || 0),
			hot: r,
			color: mt(e)
		};
	}), j = [];
	j.push({
		id: "e-clf-gate",
		fromX: w.x + w.w / 2,
		fromY: w.y,
		toX: T.x - T.w / 2,
		toY: T.y,
		color: C ? "var(--signal)" : "var(--sky)",
		width: C ? 2.6 : 1.5,
		animated: C,
		opacity: C ? .92 : .45,
		label: m ? "entsandt" : "ruhig"
	});
	let M = O.find((e) => e.active) || O[0] || null;
	for (let e of O) {
		let t = e.active && C;
		j.push({
			id: `e-gate-${e.id}`,
			fromX: T.x + T.w / 2,
			fromY: T.y,
			toX: e.x - e.w / 2,
			toY: e.y,
			color: t ? "var(--signal)" : e.active ? "var(--sky)" : "var(--dim)",
			width: t ? 2.6 : e.active ? 1.8 : 1.1,
			animated: t,
			opacity: t ? .92 : e.active ? .65 : .24,
			label: e.active ? l === "pinned" ? "gebunden" : l === "spread" ? "leitpfad" : "aktiv" : "ersatz"
		});
	}
	if (M) for (let e of te) {
		let t = e.hot || C && e.cooldownMs === 0 && x === 0 && e === te[0];
		j.push({
			id: `e-prov-${e.id}`,
			fromX: M.x + M.w / 2,
			fromY: M.y,
			toX: e.x - e.w / 2,
			toY: e.y,
			color: e.cooldownMs > 0 ? "var(--bad)" : t ? e.color : "var(--dim)",
			width: t ? 2.3 : 1.15,
			animated: t,
			opacity: e.cooldownMs > 0 ? .42 : t ? .9 : .3,
			label: e.inflight > 0 ? `${e.inflight} aktiv` : ""
		});
	}
	let N = (Array.isArray(n) ? n : []).filter((e) => {
		let t = String(e?.type || "");
		return t.startsWith("routing.") || t.startsWith("llm.");
	}).slice(-12).reverse().map((e, t) => {
		let n = e.payload && typeof e.payload == "object" ? e.payload : e, r = [
			n.von && n.nach ? `${n.von}→${n.nach}` : n.provider || e.provider,
			n.modell || n.model || e.model,
			n.grund || n.reason || n.status || n.phase,
			n.latencyMs ? `${n.latencyMs}ms` : ""
		].filter(Boolean).join(" · ") || "Pfad-Impuls";
		return {
			id: e.id || `${e.t || ""}-${t}`,
			time: String(e.t || "").slice(11, 19) || "--:--:--",
			type: String(e.type || "routing"),
			msg: r,
			fresh: t === 0
		};
	});
	return {
		width: 980,
		height: 390,
		live: C,
		strategy: l,
		activeProviderId: u,
		activeModel: d,
		totalRpm: v,
		totalTpm: y,
		totalLimit: b,
		totalInflight: x,
		coolingCount: S,
		keysCount: s.length,
		providersCount: _.length,
		metrics: f,
		classifierNode: w,
		gateNode: T,
		providerNodes: O,
		keyNodes: te,
		edges: j,
		events: N
	};
}
// factory/web/SmartRouterGraph.jsx
function _t(e, t, n, r) {
	let i = Math.max(24, (n - e) * .48);
	return `M ${e} ${t} C ${e + i} ${t}, ${n - i} ${r}, ${n} ${r}`;
}
function vt({ store: e, compact: t = !1, onOpenFull: n = null }) {
	let { routing: r, recentRoutingEvents: i, recentEvents: a, status: o, qualityTier: s, reducedMotion: c } = x(e, e.selectors.routes, y), [l, u] = (0, _.useState)("gate"), d = (0, _.useMemo)(() => i?.length ? i : (a || []).filter((e) => {
		let t = String(e?.type || "");
		return t.startsWith("routing.") || t.startsWith("llm.");
	}), [i, a]), f = (0, _.useMemo)(() => gt(r || {}, o || {}, d, { compact: t }), [
		r,
		o,
		d,
		t
	]), p = !c && s !== "not", m = (0, _.useMemo)(() => [
		f.classifierNode,
		f.gateNode,
		...f.providerNodes,
		...f.keyNodes
	], [f]).find((e) => e.id === l) || f.gateNode, h = () => /* @__PURE__ */ (0, P.jsx)("div", {
		className: "sr-svg-stage",
		children: /* @__PURE__ */ (0, P.jsxs)("svg", {
			className: "sr-svg",
			viewBox: "0 0 980 390",
			preserveAspectRatio: "xMidYMid meet",
			role: "img",
			"aria-label": "Smart Router Entscheidungs- und Key-Graph",
			children: [
				/* @__PURE__ */ (0, P.jsx)("defs", { children: /* @__PURE__ */ (0, P.jsxs)("filter", {
					id: "sr-glow",
					x: "-25%",
					y: "-25%",
					width: "150%",
					height: "150%",
					children: [/* @__PURE__ */ (0, P.jsx)("feGaussianBlur", {
						stdDeviation: "2.8",
						result: "blur"
					}), /* @__PURE__ */ (0, P.jsxs)("feMerge", { children: [/* @__PURE__ */ (0, P.jsx)("feMergeNode", { in: "blur" }), /* @__PURE__ */ (0, P.jsx)("feMergeNode", { in: "SourceGraphic" })] })]
				}) }),
				/* @__PURE__ */ (0, P.jsx)("g", {
					className: "sr-edges",
					children: f.edges.map((e, t) => {
						let n = _t(e.fromX, e.fromY, e.toX, e.toY), r = "sr-edge" + (e.animated && p ? " is-flow" : p ? " is-idle" : "");
						return /* @__PURE__ */ (0, P.jsxs)("g", { children: [/* @__PURE__ */ (0, P.jsx)("path", {
							className: r,
							d: n,
							stroke: e.color,
							strokeWidth: e.width,
							strokeOpacity: e.opacity,
							filter: e.animated && s === "full" ? "url(#sr-glow)" : void 0
						}), p && (e.animated || t % 2 == 0) ? /* @__PURE__ */ (0, P.jsx)("circle", {
							className: "sr-packet",
							r: e.animated ? 3.5 : 2.1,
							fill: e.animated ? e.color : "#ffe391",
							opacity: e.animated ? .92 : .42,
							children: /* @__PURE__ */ (0, P.jsx)("animateMotion", {
								dur: e.animated ? "1.6s" : "5.4s",
								repeatCount: "indefinite",
								begin: `${(t * .35).toFixed(2)}s`,
								path: n
							})
						}) : null] }, e.id);
					})
				}),
				/* @__PURE__ */ (0, P.jsxs)("g", {
					className: `sr-node${m.id === f.classifierNode.id ? " is-selected" : ""}`,
					onClick: () => u(f.classifierNode.id),
					children: [
						/* @__PURE__ */ (0, P.jsx)("rect", {
							x: f.classifierNode.x - f.classifierNode.w / 2,
							y: f.classifierNode.y - f.classifierNode.h / 2,
							width: f.classifierNode.w,
							height: f.classifierNode.h,
							rx: 13,
							fill: "rgba(26, 17, 11, 0.94)",
							stroke: f.classifierNode.color,
							strokeWidth: f.classifierNode.active ? 1.8 : 1.2
						}),
						/* @__PURE__ */ (0, P.jsx)("text", {
							className: "sr-node-kicker",
							x: f.classifierNode.x,
							y: f.classifierNode.y - 34,
							textAnchor: "middle",
							children: "AUFTRAG / FOKUS"
						}),
						/* @__PURE__ */ (0, P.jsx)("text", {
							className: "sr-node-title",
							x: f.classifierNode.x,
							y: f.classifierNode.y - 12,
							textAnchor: "middle",
							children: f.classifierNode.title
						}),
						/* @__PURE__ */ (0, P.jsx)("text", {
							className: "sr-node-sub",
							x: f.classifierNode.x,
							y: f.classifierNode.y + 8,
							textAnchor: "middle",
							children: f.classifierNode.subtitle
						}),
						/* @__PURE__ */ (0, P.jsx)("text", {
							className: "sr-node-sub",
							x: f.classifierNode.x,
							y: f.classifierNode.y + 28,
							textAnchor: "middle",
							fill: f.classifierNode.color,
							children: f.classifierNode.meta
						})
					]
				}),
				/* @__PURE__ */ (0, P.jsxs)("g", {
					className: `sr-node${m.id === f.gateNode.id ? " is-selected" : ""}`,
					onClick: () => u(f.gateNode.id),
					children: [
						/* @__PURE__ */ (0, P.jsx)("rect", {
							x: f.gateNode.x - f.gateNode.w / 2,
							y: f.gateNode.y - f.gateNode.h / 2,
							width: f.gateNode.w,
							height: f.gateNode.h,
							rx: 15,
							fill: "rgba(32, 21, 14, 0.96)",
							stroke: f.gateNode.color,
							strokeWidth: f.gateNode.active ? 2 : 1.3
						}),
						/* @__PURE__ */ (0, P.jsx)("text", {
							className: "sr-node-kicker",
							x: f.gateNode.x,
							y: f.gateNode.y - 40,
							textAnchor: "middle",
							children: "PFAD-TOR"
						}),
						/* @__PURE__ */ (0, P.jsx)("text", {
							className: "sr-node-title",
							x: f.gateNode.x,
							y: f.gateNode.y - 16,
							textAnchor: "middle",
							children: f.gateNode.title
						}),
						/* @__PURE__ */ (0, P.jsx)("text", {
							className: "sr-node-sub",
							x: f.gateNode.x,
							y: f.gateNode.y + 8,
							textAnchor: "middle",
							children: f.gateNode.subtitle
						}),
						/* @__PURE__ */ (0, P.jsx)("text", {
							className: "sr-node-sub",
							x: f.gateNode.x,
							y: f.gateNode.y + 28,
							textAnchor: "middle",
							fill: f.gateNode.color,
							children: f.gateNode.meta
						}),
						/* @__PURE__ */ (0, P.jsx)("text", {
							className: "sr-node-sub",
							x: f.gateNode.x,
							y: f.gateNode.y + 46,
							textAnchor: "middle",
							children: f.live ? "● Pfad fließt" : "◌ Wache am Tor"
						})
					]
				}),
				f.providerNodes.map((e) => /* @__PURE__ */ (0, P.jsxs)("g", {
					className: `sr-node${m.id === e.id ? " is-selected" : ""}`,
					onClick: () => u(e.id),
					children: [
						/* @__PURE__ */ (0, P.jsx)("rect", {
							x: e.x - e.w / 2,
							y: e.y - e.h / 2,
							width: e.w,
							height: e.h,
							rx: 12,
							fill: e.active ? "rgba(30, 22, 15, 0.96)" : "rgba(20, 14, 10, 0.85)",
							stroke: e.color,
							strokeWidth: e.hot ? 1.9 : e.active ? 1.5 : 1
						}),
						/* @__PURE__ */ (0, P.jsxs)("text", {
							className: "sr-node-kicker",
							x: e.x - e.w / 2 + 12,
							y: e.y - e.h / 2 + 15,
							children: [
								e.active ? "STIMMEN-HALLE" : "ERSATZ-HALLE",
								" ",
								e.free ? "· FREI" : ""
							]
						}),
						/* @__PURE__ */ (0, P.jsx)("text", {
							className: "sr-node-title",
							x: e.x - e.w / 2 + 12,
							y: e.y - e.h / 2 + 32,
							children: e.title
						}),
						e.models.map((t, n) => /* @__PURE__ */ (0, P.jsx)("text", {
							className: "sr-node-sub",
							x: e.x - e.w / 2 + 12,
							y: e.y - e.h / 2 + 49 + n * 14,
							children: `${String(t.id || "").split("/").pop().slice(0, 18)} · Gewicht ${t.weight ?? 1}${t.free ? " (frei)" : ""}`
						}, t.id || n))
					]
				}, e.id)),
				f.keyNodes.length ? f.keyNodes.map((e) => {
					let t = e.w - 24, n = Math.round(t * e.ratio);
					return /* @__PURE__ */ (0, P.jsxs)("g", {
						className: `sr-node${m.id === e.id ? " is-selected" : ""}`,
						onClick: () => u(e.id),
						children: [
							/* @__PURE__ */ (0, P.jsx)("rect", {
								x: e.x - e.w / 2,
								y: e.y - e.h / 2,
								width: e.w,
								height: e.h,
								rx: 10,
								fill: "rgba(22, 15, 10, 0.94)",
								stroke: e.color,
								strokeWidth: e.hot ? 1.8 : 1.15
							}),
							/* @__PURE__ */ (0, P.jsx)("circle", {
								cx: e.x - e.w / 2 + 14,
								cy: e.y - 11,
								r: 4,
								fill: e.color
							}),
							/* @__PURE__ */ (0, P.jsx)("text", {
								className: "sr-node-title",
								x: e.x - e.w / 2 + 24,
								y: e.y - 7,
								children: e.title
							}),
							/* @__PURE__ */ (0, P.jsx)("text", {
								className: "sr-node-sub",
								x: e.x - e.w / 2 + 12,
								y: e.y + 8,
								children: e.subtitle
							}),
							/* @__PURE__ */ (0, P.jsx)("rect", {
								x: e.x - e.w / 2 + 12,
								y: e.y + 15,
								width: t,
								height: 4,
								rx: 2,
								fill: "rgba(246, 232, 210, 0.12)"
							}),
							/* @__PURE__ */ (0, P.jsx)("rect", {
								x: e.x - e.w / 2 + 12,
								y: e.y + 15,
								width: Math.max(2, n),
								height: 4,
								rx: 2,
								fill: e.color
							})
						]
					}, e.id);
				}) : /* @__PURE__ */ (0, P.jsxs)("g", {
					className: "sr-node",
					children: [
						/* @__PURE__ */ (0, P.jsx)("rect", {
							x: 750,
							y: 163,
							width: 196,
							height: 64,
							rx: 10,
							fill: "rgba(22, 15, 10, 0.9)",
							stroke: "var(--warn)",
							strokeDasharray: "4 4"
						}),
						/* @__PURE__ */ (0, P.jsx)("text", {
							className: "sr-node-title",
							x: 848,
							y: 191,
							textAnchor: "middle",
							children: "Keine Siegel"
						}),
						/* @__PURE__ */ (0, P.jsx)("text", {
							className: "sr-node-sub",
							x: 848,
							y: 209,
							textAnchor: "middle",
							children: "Rüstkammer unbesetzt"
						})
					]
				})
			]
		})
	});
	return t ? /* @__PURE__ */ (0, P.jsxs)("div", {
		className: "sr-compact-wrap",
		id: "smart-router-preview",
		"aria-label": "Pfad-Netz Vorschau",
		children: [/* @__PURE__ */ (0, P.jsxs)("div", {
			className: "sr-head-bar",
			children: [/* @__PURE__ */ (0, P.jsxs)("div", {
				className: "sr-pill-strip",
				children: [/* @__PURE__ */ (0, P.jsxs)("span", {
					className: `sr-pill${f.live ? " is-live" : ""}`,
					children: [
						/* @__PURE__ */ (0, P.jsx)("b", { children: f.strategy }),
						" · ",
						f.totalRpm,
						"/",
						f.totalLimit,
						" Atem"
					]
				}), /* @__PURE__ */ (0, P.jsxs)("span", {
					className: "sr-pill",
					children: ["Stimme ", /* @__PURE__ */ (0, P.jsx)("b", { children: String(f.activeModel || "—").split("/").pop().slice(0, 18) })]
				})]
			}), n ? /* @__PURE__ */ (0, P.jsx)("button", {
				type: "button",
				className: "ghost",
				onClick: n,
				id: "open-router-stage",
				children: "bühnen-karte"
			}) : null]
		}), h()]
	}) : /* @__PURE__ */ (0, P.jsxs)("div", {
		className: "sr-wrap",
		id: "smart-router-graph",
		"aria-label": "Detailliertes Pfad-Netzwerk",
		children: [
			/* @__PURE__ */ (0, P.jsx)("div", {
				className: "sr-head-bar",
				children: /* @__PURE__ */ (0, P.jsxs)("div", {
					className: "sr-pill-strip",
					children: [
						/* @__PURE__ */ (0, P.jsxs)("span", {
							className: `sr-pill${f.live ? " is-live" : ""}`,
							children: ["Wache ", /* @__PURE__ */ (0, P.jsx)("b", { children: f.live ? "Aktiv" : "Ruht" })]
						}),
						/* @__PURE__ */ (0, P.jsxs)("span", {
							className: "sr-pill",
							children: ["Pfad-Kunst ", /* @__PURE__ */ (0, P.jsx)("b", { children: f.strategy })]
						}),
						/* @__PURE__ */ (0, P.jsxs)("span", {
							className: "sr-pill",
							children: ["Stimme ", /* @__PURE__ */ (0, P.jsx)("b", { children: f.activeModel })]
						}),
						/* @__PURE__ */ (0, P.jsxs)("span", {
							className: `sr-pill${f.coolingCount > 0 ? " is-warn" : ""}`,
							children: [
								"Siegel ",
								/* @__PURE__ */ (0, P.jsx)("b", { children: f.keysCount }),
								" · Im Flug ",
								/* @__PURE__ */ (0, P.jsx)("b", { children: f.totalInflight }),
								" · ",
								f.totalRpm,
								"/",
								f.totalLimit,
								" Atem"
							]
						})
					]
				})
			}),
			h(),
			/* @__PURE__ */ (0, P.jsxs)("div", {
				className: "sr-footer-grid",
				children: [/* @__PURE__ */ (0, P.jsxs)("div", {
					className: "sr-event-strip",
					children: [/* @__PURE__ */ (0, P.jsxs)("div", {
						className: "sr-box-head",
						children: [/* @__PURE__ */ (0, P.jsx)("span", { children: "Lebende Pfad-Signale" }), /* @__PURE__ */ (0, P.jsxs)("span", { children: [f.events.length, " Zeichen"] })]
					}), /* @__PURE__ */ (0, P.jsx)("div", {
						className: "sr-stream-list",
						children: f.events.length ? f.events.map((e) => /* @__PURE__ */ (0, P.jsxs)("div", {
							className: `sr-stream-row${e.fresh ? " is-fresh" : ""}`,
							children: [
								/* @__PURE__ */ (0, P.jsx)("span", { children: e.time }),
								/* @__PURE__ */ (0, P.jsx)("span", {
									className: "sr-ev-type",
									children: e.type
								}),
								/* @__PURE__ */ (0, P.jsx)("span", {
									className: "sr-ev-msg",
									title: e.msg,
									children: e.msg
								})
							]
						}, e.id)) : /* @__PURE__ */ (0, P.jsxs)("div", {
							className: "sr-stream-row",
							children: [
								/* @__PURE__ */ (0, P.jsx)("span", { children: "--:--:--" }),
								/* @__PURE__ */ (0, P.jsx)("span", {
									className: "sr-ev-type",
									children: "stille"
								}),
								/* @__PURE__ */ (0, P.jsx)("span", {
									className: "sr-ev-msg",
									children: "Wache am Tor — nächste Pfad-Entscheidung erscheint live"
								})
							]
						})
					})]
				}), /* @__PURE__ */ (0, P.jsxs)("div", {
					className: "sr-inspector",
					children: [/* @__PURE__ */ (0, P.jsxs)("div", {
						className: "sr-box-head",
						children: [/* @__PURE__ */ (0, P.jsx)("span", { children: "Pfad-Inspektor" }), /* @__PURE__ */ (0, P.jsx)("span", { children: m.kind })]
					}), /* @__PURE__ */ (0, P.jsxs)("div", {
						className: "sr-kv",
						children: [
							/* @__PURE__ */ (0, P.jsx)("span", { children: "Name" }),
							/* @__PURE__ */ (0, P.jsx)("span", { children: m.title }),
							/* @__PURE__ */ (0, P.jsx)("span", { children: "Stand" }),
							/* @__PURE__ */ (0, P.jsx)("span", { children: m.subtitle || "—" }),
							/* @__PURE__ */ (0, P.jsx)("span", { children: "Kraft" }),
							/* @__PURE__ */ (0, P.jsx)("span", { children: m.meta || `${m.capacity || 0} Atem-Grenze` }),
							/* @__PURE__ */ (0, P.jsx)("span", { children: "Gilde-Werte" }),
							/* @__PURE__ */ (0, P.jsxs)("span", { children: [
								"Umweg ",
								f.metrics.regret,
								" · Abwehr ",
								f.metrics.rejects,
								" · Verlust ",
								f.metrics.loss
							] })
						]
					})]
				})]
			})
		]
	});
}
// factory/web/BuehnenText.jsx
var yt = 8e3;
function bt({ store: e }) {
	let t = x(e, (e) => e.guild), [n, r] = (0, _.useState)([]), [i, a] = (0, _.useState)(0), o = (0, _.useMemo)(() => [...Array.isArray(t?.team) ? t.team : [], ...!t?.team?.length && Array.isArray(t?.identities) ? t.identities : []].filter((e) => e?.latest?.stage || e?.stage), [t]);
	(0, _.useEffect)(() => {
		if (o.length) return;
		let e = !0;
		return j("/api/identities").then((t) => {
			e && r((Array.isArray(t?.identities) ? t.identities : []).filter((e) => e?.latest?.stage || e?.stageText));
		}).catch(() => {}), () => {
			e = !1;
		};
	}, [o.length]);
	let s = o.length ? o : n;
	(0, _.useEffect)(() => {
		if (s.length < 2) return;
		let e = setInterval(() => a((e) => (e + 1) % s.length), yt);
		return () => clearInterval(e);
	}, [s.length]);
	let c = (0, _.useMemo)(() => s[i % (s.length || 1)] || null, [s, i]), l = c?.latest || {}, u = l.stage || c?.stage || c?.stageText || "Die Bühne wartet auf den ersten Zug.", d = l.status || "", f = t?.cap || 100, p = [
		c?.name || c?.role,
		c?.roleLabel || c?.role || "",
		c?.level ? "Lv " + c.level : "",
		c?.toneLabel ? "Ton: " + c.toneLabel : "",
		c?.lines ? "Pool " + (c.lines.total || 0) + "/" + f : ""
	].filter(Boolean).join(" · ");
	return /* @__PURE__ */ (0, P.jsxs)("div", {
		className: "l4-buehnen-text",
		"aria-live": "polite",
		children: [
			/* @__PURE__ */ (0, P.jsx)("span", {
				className: "l4-bt-kicker",
				children: "Bühne"
			}),
			/* @__PURE__ */ (0, P.jsx)("p", {
				className: "l4-bt-line",
				children: u
			}),
			d ? /* @__PURE__ */ (0, P.jsx)("p", {
				className: "l4-bt-quote",
				children: d
			}) : null,
			/* @__PURE__ */ (0, P.jsx)("span", {
				className: "l4-bt-meta",
				children: p
			})
		]
	});
}
// factory/ui/l4-selectors.js
function xt(e) {
	if (!e) return "Bühne";
	try {
		return Ve(e)?.name || e;
	} catch {
		return e;
	}
}
function St(e) {
	let t = 0, n = String(e || "");
	for (let e = 0; e < n.length; e += 1) t = (t << 5) - t + n.charCodeAt(e) | 0;
	return Math.abs(t).toString(36);
}
function Ct(e, t = 110) {
	let n = String(e || "").replace(/\s+/g, " ").trim();
	return n.length > t ? n.slice(0, t - 1).trimEnd() + "…" : n;
}
function wt(e, t = []) {
	let n = [], r = Array.isArray(e?.threads) ? e.threads : [];
	for (let e of r) {
		let t = Array.isArray(e?.comments) ? e.comments : [], r = t.at(-1), i = r?.body || r?.text || r?.content || "";
		if (!i) continue;
		let a = r?.author || r?.role || "", o = e?.role && e.role !== a ? e.role : "Bühne";
		n.push({
			key: "board:" + (e.id || "") + ":" + t.length + ":" + St(i),
			from: xt(a),
			to: xt(o),
			text: Ct(i),
			kind: "note"
		});
	}
	for (let e of t || []) String(e?.type || "") === "job.delegated" && n.push({
		key: "delegated:" + (e.id || St(e.role + (e.task || ""))),
		from: "Orchestrator",
		to: xt(e.role),
		text: Ct("Delegation: " + (e.task || e.summary || "Auftrag"), 90),
		kind: "order"
	});
	return n;
}
function Tt(e, t) {
	let n = new Map(e || []), r = t?.roles && typeof t.roles == "object" ? t.roles : {}, i = [];
	for (let [e, t] of Object.entries(r)) {
		let r = Number(t?.level || 0);
		if (!r) continue;
		let a = n.get(e);
		a !== void 0 && r > a && i.push({
			role: e,
			level: r
		}), n.set(e, r);
	}
	return {
		levels: n,
		raised: i
	};
}
// factory/web/Letters.jsx
var Et = 8200, Dt = 500;
function Ot({ store: e }) {
	let t = x(e, (e) => e.board), n = x(e, (e) => e.boardLoaded), r = x(e, (e) => e.recentEvents), i = x(e, (e) => e.guild), a = (0, _.useRef)(/* @__PURE__ */ new Set()), o = (0, _.useRef)(!1), s = (0, _.useRef)(/* @__PURE__ */ new Set()), c = (0, _.useRef)(!1), l = (0, _.useRef)(/* @__PURE__ */ new Set()), [u, d] = (0, _.useState)([]), f = (e) => {
		if (e.length) {
			for (let t of e) {
				let e = setTimeout(() => {
					l.current.delete(e), d((e) => e.filter((e) => e.key !== t.key));
				}, Et);
				l.current.add(e);
			}
			d((t) => [...t, ...e].slice(-6));
		}
	};
	return (0, _.useEffect)(() => {
		if (!n) return;
		let e = wt(t, r);
		if (!o.current) {
			for (let t of e) a.current.add(t.key);
			o.current = !0;
			return;
		}
		let i = e.filter((e) => !a.current.has(e.key));
		for (let e of i) a.current.add(e.key);
		a.current.size > Dt && (a.current = new Set([...a.current].slice(-500))), f(i);
	}, [
		t,
		n,
		r
	]), (0, _.useEffect)(() => {
		if (!i) return;
		let e = (i.team || []).filter((e) => e?.latest?.status).map((e) => ({
			key: `guild:${e.id}:${e.latest.status}`,
			from: e.name,
			to: "du",
			text: e.latest.status,
			kind: "note"
		}));
		if (!c.current) {
			for (let t of e) s.current.add(t.key);
			c.current = !0;
			return;
		}
		let t = e.filter((e) => !s.current.has(e.key));
		for (let e of t) s.current.add(e.key);
		s.current.size > Dt && (s.current = new Set([...s.current].slice(-500))), f(t);
	}, [i]), (0, _.useEffect)(() => () => {
		for (let e of l.current) clearTimeout(e);
		l.current.clear();
	}, []), /* @__PURE__ */ (0, P.jsx)("div", {
		className: "l4-letter-layer",
		"aria-hidden": "true",
		children: u.map((e) => /* @__PURE__ */ (0, P.jsxs)("div", {
			className: "l4-letter is-" + e.kind,
			children: [
				/* @__PURE__ */ (0, P.jsx)("span", { className: "l4-letter-flap" }),
				/* @__PURE__ */ (0, P.jsxs)("span", {
					className: "l4-letter-route",
					children: [
						e.from,
						" ",
						/* @__PURE__ */ (0, P.jsx)("i", { children: "→" }),
						" ",
						e.to
					]
				}),
				/* @__PURE__ */ (0, P.jsx)("span", {
					className: "l4-letter-text",
					children: e.text
				})
			]
		}, e.key))
	});
}
// factory/web/TeamGrowth.jsx
function kt(e) {
	return (e?.skills || []).map((e) => e?.name).filter(Boolean).join(", ");
}
function At({ store: e }) {
	let t = x(e, (e) => e.guild), n = t?.team || [], r = Number(t?.pool?.total || t?.identities?.length || 0);
	return t ? /* @__PURE__ */ (0, P.jsxs)("details", {
		className: "l4-team-growth",
		children: [/* @__PURE__ */ (0, P.jsxs)("summary", { children: [
			"Team · ",
			n.length,
			" aus ",
			r,
			/* @__PURE__ */ (0, P.jsx)("span", { children: " · XP + Router" })
		] }), /* @__PURE__ */ (0, P.jsxs)("div", {
			className: "l4-tg-list",
			children: [n.map((e) => /* @__PURE__ */ (0, P.jsxs)("div", {
				className: "l4-tg-row is-guild",
				title: [
					e.reason,
					kt(e) ? `Skills: ${kt(e)}` : "",
					e.latest?.status
				].filter(Boolean).join("\n"),
				children: [
					/* @__PURE__ */ (0, P.jsxs)("span", {
						className: "l4-tg-name",
						children: [
							/* @__PURE__ */ (0, P.jsx)(ve, {
								name: e.icon,
								size: 13
							}),
							/* @__PURE__ */ (0, P.jsx)("b", { children: e.name }),
							/* @__PURE__ */ (0, P.jsx)("small", { children: e.roleLabel || e.role })
						]
					}),
					/* @__PURE__ */ (0, P.jsxs)("span", { children: ["Lv ", e.level || 1] }),
					/* @__PURE__ */ (0, P.jsxs)("span", { children: [e.xp || 0, " EP"] }),
					/* @__PURE__ */ (0, P.jsx)("em", { children: Math.round(Number(e.score || 0) * 100) })
				]
			}, e.id)), n.length ? null : /* @__PURE__ */ (0, P.jsx)("div", {
				className: "l4-tg-empty",
				children: "Kein Modell im Pool. Wähle in der Rüstkammer Modelle aus; die Gilde bildet daraus Identitäten."
			})]
		})]
	}) : null;
}
// factory/web/StageIsland.jsx
function jt({ store: e }) {
	let t = x(e, (e) => e.status?.board || {});
	return /* @__PURE__ */ (0, P.jsxs)("div", {
		className: "legend",
		"aria-label": "Zustände der Zustellung",
		children: [
			/* @__PURE__ */ (0, P.jsxs)("span", { children: [
				/* @__PURE__ */ (0, P.jsx)("i", { className: "open" }),
				"zugestellt ",
				/* @__PURE__ */ (0, P.jsx)("b", {
					id: "lg-delivered",
					children: t.delivered || 0
				})
			] }),
			/* @__PURE__ */ (0, P.jsxs)("span", { children: [
				/* @__PURE__ */ (0, P.jsx)("i", { className: "fetched" }),
				"abgerufen ",
				/* @__PURE__ */ (0, P.jsx)("b", {
					id: "lg-fetched",
					children: t.fetched || 0
				})
			] }),
			/* @__PURE__ */ (0, P.jsxs)("span", { children: [
				/* @__PURE__ */ (0, P.jsx)("i", { className: "seen" }),
				"gelesen ",
				/* @__PURE__ */ (0, P.jsx)("b", {
					id: "lg-seen",
					children: t.seen || 0
				})
			] }),
			/* @__PURE__ */ (0, P.jsxs)("span", { children: [
				/* @__PURE__ */ (0, P.jsx)("i", { className: "done" }),
				"geantwortet ",
				/* @__PURE__ */ (0, P.jsx)("b", {
					id: "lg-done",
					children: t.done || 0
				})
			] })
		]
	});
}
function Mt({ store: e }) {
	let { jobs: t, runningJobs: n, recentEvents: r } = x(e, (e) => ({
		jobs: e.status?.jobs || [],
		runningJobs: e.status?.runningJobs || [],
		recentEvents: e.recentEvents || []
	})), i = n.length ? t.find((e) => e.id === n[0].id) || n[0] : t.find((e) => e.state === "running" || e.state === "waiting") || null, a = r.length ? r[r.length - 1] : null, o = i ? null : t.find((e) => e.state === "complete" || e.state === "failed"), s = !!i, c = i?.role || a?.role || o?.role || "", l = c ? Ve(c) : null, u = String(a?.type || ""), d = i ? $e(i) : null, f = ze({
		activeJob: i,
		latestEvent: a,
		recentCompleted: o,
		actorName: l?.name || c,
		phaseLabel: d?.label || "",
		taskShort: Je((i || o)?.task, 34),
		nowMs: Date.now()
	}), p = f.tagText, m = u.startsWith("routing.") ? " is-warn" : s ? " is-live" : "", h = f.summary;
	return /* @__PURE__ */ (0, P.jsxs)("button", {
		type: "button",
		className: "live-activity-card" + (s ? " is-live" : ""),
		onClick: () => {
			i?.id ? e.openJobDossier(i.id).catch(() => {}) : o?.id ? e.openJobDossier(o.id).catch(() => {}) : e.setMonitorTab("trace");
		},
		title: h,
		children: [
			/* @__PURE__ */ (0, P.jsx)("span", {
				className: "la-orb",
				"aria-hidden": "true"
			}),
			/* @__PURE__ */ (0, P.jsxs)("span", {
				className: "la-copy",
				children: [/* @__PURE__ */ (0, P.jsxs)("span", {
					className: "la-kicker",
					children: ["Schmiede-Puls", /* @__PURE__ */ (0, P.jsx)("span", {
						className: "la-pill" + m,
						children: p
					})]
				}), /* @__PURE__ */ (0, P.jsx)("span", {
					className: "la-text",
					children: h
				})]
			}),
			/* @__PURE__ */ (0, P.jsxs)("span", {
				className: "la-bars",
				"aria-hidden": "true",
				children: [
					/* @__PURE__ */ (0, P.jsx)("i", {}),
					/* @__PURE__ */ (0, P.jsx)("i", {}),
					/* @__PURE__ */ (0, P.jsx)("i", {}),
					/* @__PURE__ */ (0, P.jsx)("i", {})
				]
			})
		]
	});
}
function Nt({ store: e }) {
	let { status: t, routing: n, board: r, connection: i, healthFilter: a } = x(e, (e) => ({
		status: e.status,
		routing: e.routing,
		board: e.board,
		connection: e.connection,
		healthFilter: e.healthFilter
	}), y), o = pt(t || {
		jobs: [],
		agents: []
	}, n || { keys: [] }, r || { threads: [] }, { connection: i }).swarmHealth;
	return /* @__PURE__ */ (0, P.jsxs)("div", {
		className: "swarm-health-card",
		id: "swarm-health-hud",
		"data-overall": o.overall,
		"aria-label": "Gilden-Vitalität",
		children: [/* @__PURE__ */ (0, P.jsxs)("div", {
			className: "sh-head",
			children: [
				/* @__PURE__ */ (0, P.jsx)("span", {
					className: "sh-orb sh-" + o.overall,
					"aria-hidden": "true"
				}),
				/* @__PURE__ */ (0, P.jsx)("span", {
					className: "sh-title",
					children: "Gilden-Vitalität"
				}),
				/* @__PURE__ */ (0, P.jsx)("span", {
					className: "sh-overall sh-" + o.overall,
					children: o.overallLabel
				}),
				a ? /* @__PURE__ */ (0, P.jsx)("button", {
					type: "button",
					className: "sh-filter-reset",
					onClick: () => e.setHealthFilter(a),
					title: "Hervorhebung zurücksetzen",
					children: "Alle"
				}) : null,
				/* @__PURE__ */ (0, P.jsxs)("span", {
					className: "sh-score",
					children: [o.score, "%"]
				})
			]
		}), /* @__PURE__ */ (0, P.jsx)("div", {
			className: "sh-states",
			role: "group",
			"aria-label": "Zustände der Gefährten",
			children: at.map((t) => {
				let n = o.counts[t.id] || 0, r = a === t.id;
				return /* @__PURE__ */ (0, P.jsxs)("button", {
					type: "button",
					className: "sh-chip sh-state-" + t.id + (r ? " is-on" : "") + (n === 0 ? " is-empty" : ""),
					"aria-pressed": r,
					onClick: () => e.setHealthFilter(t.id),
					title: `${t.label}: ${n} Gefährte${n === 1 ? "" : "n"} (Klick zum Hervorheben)`,
					children: [
						/* @__PURE__ */ (0, P.jsx)("span", {
							className: "sh-pulse-dot sh-state-" + t.id,
							"aria-hidden": "true"
						}),
						/* @__PURE__ */ (0, P.jsx)("span", {
							className: "sh-chip-label",
							children: t.label
						}),
						/* @__PURE__ */ (0, P.jsx)("b", {
							className: "sh-chip-count",
							children: n
						})
					]
				}, t.id);
			})
		})]
	});
}
var Pt = _.memo(function({ store: e, stageBridge: t }) {
	let n = (0, _.useRef)(null), r = (0, _.useRef)({
		graphSig: "",
		lastFxBatchKey: ""
	});
	return (0, _.useEffect)(() => {
		let i = n.current;
		if (!i || !t) return;
		t.resetGraphDiffCache?.();
		let a = (e) => {
			let n = {
				...r.current,
				focusAgent: e.focusAgent,
				focusKey: e.focusKey,
				healthFilter: e.healthFilter,
				qualityTier: e.qualityTier,
				reducedMotion: e.reducedMotion,
				connection: e.connection,
				recentEvents: e.recentEvents,
				projectionHints: e.projectionHints,
				projectionBatchKey: e.projectionBatchKey,
				teamSlots: e.teamSlots,
				progression: e.progression,
				schedulerActive: e.schedulerActive
			};
			t.renderGraph(e.status || {
				jobs: [],
				agents: []
			}, e.routing || { keys: [] }, e.board || { threads: [] }, n), r.current.graphSig = n.graphSig, r.current.lastFxBatchKey = n.lastFxBatchKey;
		};
		a(e.selectors.stage(e.getState()));
		let o = e.subscribeSelector(e.selectors.stage, (e) => a(e), y), s = (t) => {
			if (t.target.closest?.("[data-open-router]")) {
				e.setStageView?.("router");
				return;
			}
			let n = t.target.closest?.("[data-agent]");
			n && e.openAgentDossier(n.dataset.agent, null).catch((t) => e.showToast("Agent nicht lesbar: " + t.message));
		}, c = (n) => {
			if (n.key === "Escape") {
				t.setPointerTarget?.(null);
				return;
			}
			if (n.key !== "Enter" && n.key !== " ") return;
			if (n.target.closest?.("[data-open-router]")) {
				n.preventDefault(), e.setStageView?.("router");
				return;
			}
			let r = n.target.closest?.("[data-agent]");
			r && (n.preventDefault(), e.openAgentDossier(r.dataset.agent, null).catch((t) => e.showToast("Agent nicht lesbar: " + t.message)));
		}, l = (e) => {
			let n = e.target.closest?.("[data-agent]");
			n && t.setPointerTarget?.(n.dataset.agent);
		}, u = (e) => {
			let n = e.target.closest?.("[data-agent]");
			n && e.relatedTarget?.closest?.("[data-agent]") !== n && t.setPointerTarget?.(null);
		}, d = () => {
			t.setPointerTarget?.(null);
		}, f = (e) => {
			let n = e.target.closest?.("[data-agent]");
			n && t.setPointerTarget?.(n.dataset.agent);
		}, p = (e) => {
			let n = e.target.closest?.("[data-agent]");
			n && e.relatedTarget?.closest?.("[data-agent]") !== n && t.setPointerTarget?.(null);
		};
		return i.addEventListener("click", s), i.addEventListener("keydown", c), i.addEventListener("pointerover", l), i.addEventListener("pointerout", u), i.addEventListener("pointerleave", d), i.addEventListener("focusin", f), i.addEventListener("focusout", p), () => {
			o(), t.setPointerTarget?.(null), i.removeEventListener("click", s), i.removeEventListener("keydown", c), i.removeEventListener("pointerover", l), i.removeEventListener("pointerout", u), i.removeEventListener("pointerleave", d), i.removeEventListener("focusin", f), i.removeEventListener("focusout", p);
		};
	}, [e, t]), /* @__PURE__ */ (0, P.jsxs)("div", {
		className: "netwrap",
		children: [/* @__PURE__ */ (0, P.jsxs)("svg", {
			ref: n,
			id: "graph",
			viewBox: "0 0 1060 560",
			preserveAspectRatio: "xMidYMid meet",
			role: "img",
			"aria-label": "Netzwerk aus Agenten, Daemon und Provider",
			children: [
				/* @__PURE__ */ (0, P.jsx)("g", { id: "bg-layer" }),
				/* @__PURE__ */ (0, P.jsx)("g", { id: "graph-layer" }),
				/* @__PURE__ */ (0, P.jsx)("g", { id: "fx-layer" })
			]
		}), /* @__PURE__ */ (0, P.jsx)(Ot, { store: e })]
	});
}, () => !0);
function Ft({ store: e }) {
	let { progression: t, teamSlots: n } = x(e, (e) => ({
		progression: e.progression,
		teamSlots: e.teamSlots
	}), y), r = it(t, n), i = r.calibrationBasis === "calibrated_baseline" ? "Basis: Geeicht" : "Basis: Gilde P7";
	return /* @__PURE__ */ (0, P.jsxs)("div", {
		className: "stage-skill-hud",
		id: "swarm-skill-hud",
		title: `Schwellen: ${(r.thresholds || []).join(" / ")} · Lokale Gilden-Baseline aktiv`,
		children: [
			/* @__PURE__ */ (0, P.jsx)("span", {
				className: "baseline-pill",
				children: i
			}),
			/* @__PURE__ */ (0, P.jsxs)("span", { children: ["Talente ", /* @__PURE__ */ (0, P.jsx)("b", { children: r.skillsCount })] }),
			/* @__PURE__ */ (0, P.jsxs)("span", { children: ["⚡ Meisterkräfte ", /* @__PURE__ */ (0, P.jsx)("b", { children: r.secretPowers })] }),
			r.xpPenalties > 0 || r.redemptionBonuses > 0 ? /* @__PURE__ */ (0, P.jsxs)("span", { children: [
				r.xpPenalties > 0 ? /* @__PURE__ */ (0, P.jsxs)(P.Fragment, { children: ["−EP ", /* @__PURE__ */ (0, P.jsx)("b", { children: r.xpPenalties })] }) : null,
				r.xpPenalties > 0 && r.redemptionBonuses > 0 ? " · " : null,
				r.redemptionBonuses > 0 ? /* @__PURE__ */ (0, P.jsxs)(P.Fragment, { children: ["+Bonus ", /* @__PURE__ */ (0, P.jsx)("b", { children: r.redemptionBonuses })] }) : null
			] }) : null,
			r.fusionReadyAgents > 0 ? /* @__PURE__ */ (0, P.jsxs)("span", {
				className: "is-fuse-hot",
				children: [
					"⚡ ",
					/* @__PURE__ */ (0, P.jsx)("b", { children: r.fusionReadyAgents }),
					" verschmelzbar"
				]
			}) : null
		]
	});
}
function It({ store: e, stageView: t }) {
	return /* @__PURE__ */ (0, P.jsxs)("div", {
		className: "stage-view-switch",
		role: "tablist",
		"aria-label": "Bühnenansicht",
		children: [/* @__PURE__ */ (0, P.jsx)("button", {
			type: "button",
			id: "stage-view-swarm",
			role: "tab",
			"aria-selected": t === "swarm",
			className: "stage-view-btn" + (t === "swarm" ? " on" : ""),
			onClick: () => e.setStageView?.("swarm"),
			children: "Gilde"
		}), /* @__PURE__ */ (0, P.jsx)("button", {
			type: "button",
			id: "stage-view-router",
			role: "tab",
			"aria-selected": t === "router",
			className: "stage-view-btn" + (t === "router" ? " on" : ""),
			onClick: () => e.setStageView?.("router"),
			children: "Pfad-Netz"
		})]
	});
}
function Lt({ store: e, stageBridge: t }) {
	let n = x(e, (e) => e.stageView || "swarm");
	return (0, _.useEffect)(() => {
		n !== "swarm" && t?.setPointerTarget?.(null);
	}, [n, t]), /* @__PURE__ */ (0, P.jsxs)("section", {
		className: "panel net",
		id: "p-net",
		children: [
			/* @__PURE__ */ (0, P.jsxs)("div", {
				className: "phead stage-hud",
				children: [
					/* @__PURE__ */ (0, P.jsxs)("div", {
						className: "stage-hud-left",
						children: [/* @__PURE__ */ (0, P.jsxs)("div", {
							className: "stage-title-pill",
							children: [/* @__PURE__ */ (0, P.jsx)("span", {
								className: "stage-title-dot",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, P.jsx)("h2", { children: n === "router" ? "Pfad-Netzwerk" : "Gilden-Bühne" })]
						}), /* @__PURE__ */ (0, P.jsx)(It, {
							store: e,
							stageView: n
						})]
					}),
					n === "swarm" ? /* @__PURE__ */ (0, P.jsx)(jt, { store: e }) : null,
					/* @__PURE__ */ (0, P.jsxs)("div", {
						className: "stage-hud-right",
						children: [/* @__PURE__ */ (0, P.jsxs)("div", {
							className: "pact",
							children: [
								/* @__PURE__ */ (0, P.jsx)("button", {
									className: "ghost",
									id: "config",
									type: "button",
									onClick: () => e.openConfigDossier(null, "config").catch((t) => e.showToast("Rüstkammer nicht lesbar: " + t.message)),
									children: "Rüstkammer"
								}),
								/* @__PURE__ */ (0, P.jsx)("button", {
									className: "ghost",
									id: "hist",
									type: "button",
									onClick: () => e.openHistoryDossier("hist").catch((t) => e.showToast("Chronik nicht lesbar: " + t.message)),
									children: "Veteranen"
								}),
								/* @__PURE__ */ (0, P.jsx)("button", {
									className: "ghost",
									id: "perf-open",
									type: "button",
									onClick: () => e.openPerfDossier("perf-open"),
									children: "Puls"
								})
							]
						}), /* @__PURE__ */ (0, P.jsx)("span", {
							className: "hint",
							children: /* @__PURE__ */ (0, P.jsx)("span", {
								id: "net-hint",
								children: "Schmiede ruht"
							})
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, P.jsx)("div", {
				className: "stage-pane" + (n === "swarm" ? "" : " is-hidden"),
				children: /* @__PURE__ */ (0, P.jsx)(Pt, {
					store: e,
					stageBridge: t
				})
			}),
			n === "router" ? /* @__PURE__ */ (0, P.jsx)("div", {
				className: "stage-pane",
				children: /* @__PURE__ */ (0, P.jsx)(vt, { store: e })
			}) : null,
			n === "swarm" ? /* @__PURE__ */ (0, P.jsxs)("div", {
				className: "stage-bottom-hud",
				children: [
					/* @__PURE__ */ (0, P.jsxs)("div", {
						className: "stage-bottom-meta",
						children: [/* @__PURE__ */ (0, P.jsx)(Mt, { store: e }), /* @__PURE__ */ (0, P.jsx)(Ft, { store: e })]
					}),
					/* @__PURE__ */ (0, P.jsx)(Nt, { store: e }),
					/* @__PURE__ */ (0, P.jsx)(At, { store: e })
				]
			}) : null,
			/* @__PURE__ */ (0, P.jsx)(bt, { store: e })
		]
	});
}
// factory/web/Avatar.jsx
function Rt({ role: e, size: t = 22 }) {
	let n = String(e ?? ""), r = oe(n);
	return /* @__PURE__ */ (0, P.jsx)("span", {
		className: "avatar" + (t < 22 ? " sm" : ""),
		style: {
			"--ring": r,
			width: `${t}px`,
			height: `${t}px`
		},
		title: n,
		children: /* @__PURE__ */ (0, P.jsx)("img", {
			src: ae(n),
			alt: "",
			width: t,
			height: t,
			loading: "lazy",
			decoding: "async"
		})
	});
}
// factory/web/OrchestratorChatPanel.jsx
var zt = /* @__PURE__ */ new Set([
	"queued",
	"running",
	"waiting"
]), Bt = [
	"Status & offene Aufgaben im Projekt zusammenfassen",
	"Codebase auf Risiken prüfen und Review delegieren",
	"Nächsten Umsetzungsschritt planen und verteilen"
];
function Vt(e) {
	let t = String(e || "");
	return t.length >= 16 ? t.slice(11, 16) : "jetzt";
}
function Ht({ store: e }) {
	let { jobs: t, missions: n, events: r, recentEvents: i, sessions: a, selectedSessionId: o, optimisticChat: s, progression: c } = x(e, e.selectors.orchestratorChat), [l, u] = (0, _.useState)(""), [d, f] = (0, _.useState)(""), [p, m] = (0, _.useState)(!1), [h, g] = (0, _.useState)(!1), [v, y] = (0, _.useState)({
		pending: [],
		grants: [],
		contracts: []
	}), b = (0, _.useRef)(null), S = async () => {
		if (!o) y({
			pending: [],
			grants: [],
			contracts: []
		});
		else try {
			let t = "?sessionId=" + encodeURIComponent(o), [n, r] = await Promise.all([e.api("/api/permissions" + t).catch(() => ({
				pending: [],
				grants: []
			})), e.api("/api/contract-requests" + t).catch(() => ({ requests: [] }))]);
			y({
				pending: n.pending || [],
				grants: n.grants || [],
				contracts: (r.requests || []).filter((e) => e.status === "pending")
			});
		} catch {}
	};
	(0, _.useEffect)(() => {
		if (S(), !o) return;
		let e = setInterval(() => {
			S();
		}, 6e3);
		return () => clearInterval(e);
	}, [o]);
	let C = async (t, n, r = "once") => {
		try {
			await e.api("/api/permissions/" + encodeURIComponent(t) + "/decision", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					decision: n,
					scope: r
				})
			}), e.showToast(n === "allow" ? r === "always" ? "dauerhaft erlaubt" : "einmal erlaubt" : "abgelehnt"), await S();
		} catch (t) {
			e.showToast("Freigabe fehlgeschlagen: " + t.message);
		}
	}, w = async (t, n) => {
		try {
			await e.api("/api/contract-requests/" + encodeURIComponent(t) + "/decision", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ decision: n })
			}), e.showToast(n === "allow" ? "Arbeitsregel angepasst" : "Anpassung abgelehnt"), await e.refreshAll(), await S();
		} catch (t) {
			e.showToast("Entscheidung fehlgeschlagen: " + t.message);
		}
	}, T = a.find((e) => e.id === o) || null, E = (0, _.useMemo)(() => o ? t.filter((e) => e.sessionId === o) : t, [t, o]), D = (0, _.useMemo)(() => E.filter((e) => e.role === "orchestrator" && String(e.jobKind || "work") !== "skill_outjob").slice(0, 14).reverse(), [E]), O = (0, _.useMemo)(() => E.filter((e) => e.role !== "orchestrator" && !e.parentId && String(e.jobKind || "work") !== "skill_outjob").slice(0, 8).reverse(), [E]), k = (0, _.useMemo)(() => E.find((e) => e.role === "orchestrator" && String(e.jobKind || "work") !== "skill_outjob" && zt.has(e.state)) || null, [E]), A = n?.current && (!o || n.current.sessionId === o) ? n.current : null, ee = (0, _.useMemo)(() => {
		let e = /* @__PURE__ */ new Map();
		for (let t of E) zt.has(t.state) && String(t.jobKind || "work") !== "skill_outjob" && (e.has(t.role) || e.set(t.role, t));
		return [...e.values()].slice(0, 6);
	}, [E]), te = (0, _.useMemo)(() => {
		if (!A) return {
			pct: 0,
			label: "Bereit",
			goal: "Direktkanal zu Kuro bereit — Auftrag oder Frage senden."
		};
		let e = A.stages || [], t = e.filter((e) => e.state === "complete").length, n = e.some((e) => e.state === "running"), r = e.length ? Math.round((t + (n ? .5 : 0)) / e.length * 100) : A.state === "complete" ? 100 : 18, i = A.state === "blocked" ? "Blockiert" : A.state === "complete" ? "Fertig" : "Aktiv";
		return {
			pct: Math.max(0, Math.min(100, r)),
			label: i,
			goal: String(A.goal || "").replace(/\s+/g, " ").trim() || "Mission aktiv"
		};
	}, [A]), j = (0, _.useMemo)(() => {
		let e = /* @__PURE__ */ new Map();
		for (let n of t) {
			if (!n.parentId || String(n.jobKind || "work") === "skill_outjob") continue;
			let t = e.get(n.parentId) || [];
			t.push(n), e.set(n.parentId, t);
		}
		return e;
	}, [t]), M = (0, _.useMemo)(() => {
		let e = /* @__PURE__ */ new Map();
		for (let n of t) String(n.jobKind || "work") === "skill_outjob" && n.sourceJobId && (e.has(n.sourceJobId) || e.set(n.sourceJobId, n));
		return e;
	}, [t]), N = (0, _.useMemo)(() => {
		let e = /* @__PURE__ */ new Map();
		for (let t of c?.recentImpulses || []) t?.jobId && !e.has(t.jobId) && e.set(t.jobId, t);
		for (let t of [...i, ...r]) {
			if (!String(t?.type || "").startsWith("skill.") || t.type === "skill.activated" || t.type === "skill.outjob.start" || t.type === "skill.outjob.queued") continue;
			let n = t.payload && typeof t.payload == "object" ? t.payload : t;
			n.jobId && n.summary && !e.has(n.jobId) && e.set(n.jobId, {
				jobId: n.jobId,
				summary: n.summary,
				action: t.type.replace("skill.", ""),
				skillName: n.skillName
			});
		}
		return e;
	}, [
		c,
		i,
		r
	]), ne = (0, _.useMemo)(() => {
		let e = /* @__PURE__ */ new Map();
		for (let n of t) Array.isArray(n.activatedSkills) && n.activatedSkills.length && e.set(n.id, n.activatedSkills);
		for (let t of [...i, ...r]) {
			if (t?.type !== "skill.activated") continue;
			let n = t.payload && typeof t.payload == "object" ? t.payload : t;
			if (!n.jobId || !n.skillName) continue;
			let r = e.get(n.jobId) || [];
			r.some((e) => e.skillName === n.skillName) || e.set(n.jobId, [...r, n]);
		}
		return e;
	}, [
		t,
		i,
		r
	]), re = (0, _.useMemo)(() => {
		let e = [], t = /* @__PURE__ */ new Set();
		for (let n of D) {
			let r = n.createdAt || "", i = String(n.task || "").trim();
			i && (t.add(i.toLowerCase()), e.push({
				id: `u-${n.id}`,
				who: "user",
				text: i,
				time: Vt(r),
				sortKey: r || n.id,
				jobId: n.id
			}));
			let a = j.get(n.id) || [], o = zt.has(n.state), s = String(n.resultPreview || n.contract?.summary || n.error || (o ? "Koordiniert den Auftrag." : "Kein Ergebnisbericht.")).trim(), c = o ? null : N.get(n.id) || null, l = M.get(n.id) || null, u = ne.get(n.id) || [];
			e.push({
				id: `k-${n.id}`,
				who: "kuro",
				role: "orchestrator",
				authorName: "Kuro",
				authorRole: "Orchestrator",
				tag: $e(n).label,
				text: s,
				learningNote: c?.summary || (l?.state === "running" ? "⚒ Skill-Schmiede Outjob läuft…" : null),
				activatedSkills: u,
				state: n.state || "queued",
				exit: n.exit,
				time: Vt(n.finishedAt || n.createdAt),
				sortKey: (n.finishedAt || r || n.id) + "~1",
				jobId: n.id
			});
			for (let t of a.slice(0, 4)) {
				let r = Ve(t.role), i = String(t.resultPreview || t.contract?.summary || t.error || (zt.has(t.state) ? "Noch kein Zwischenbericht." : "Ohne Ergebnisbericht.")).trim(), a = t.state === "complete" && N.get(t.id) || null, o = M.get(t.id) || null, s = ne.get(t.id) || [];
				e.push({
					id: `c-${t.id}`,
					who: "agent",
					role: t.role,
					authorName: r.name,
					authorRole: r.role,
					tag: $e(t).label,
					text: i,
					learningNote: a?.summary || (o?.state === "running" ? "⚒ Skill-Schmiede Outjob läuft…" : null),
					activatedSkills: s,
					state: t.state || "queued",
					time: Vt(t.finishedAt || t.createdAt),
					sortKey: (t.finishedAt || t.createdAt || n.id) + "~2",
					jobId: t.id
				});
			}
		}
		for (let t of O) {
			let n = Ve(t.role), r = t.state === "complete" && N.get(t.id) || null, i = M.get(t.id) || null, a = ne.get(t.id) || [];
			e.push({
				id: `s-${t.id}`,
				who: "agent",
				role: t.role,
				authorName: n.name,
				authorRole: n.role,
				tag: $e(t).label,
				text: String(t.resultPreview || t.contract?.summary || t.error || t.task || "Auftrag").trim(),
				learningNote: r?.summary || (i?.state === "running" ? "⚒ Skill-Schmiede Outjob läuft…" : null),
				activatedSkills: a,
				state: t.state || "queued",
				time: Vt(t.finishedAt || t.createdAt),
				sortKey: (t.finishedAt || t.createdAt || t.id) + "~1",
				jobId: t.id
			});
		}
		let n = [...i, ...r], a = /* @__PURE__ */ new Set();
		for (let r of n) {
			if (!r || a.has(r.id)) continue;
			a.add(r.id);
			let n = String(r.type || ""), i = r.payload && typeof r.payload == "object" ? r.payload : r;
			if (n === "user.message" && (i.body || i.message || i.text)) {
				let n = String(i.body || i.message || i.text).trim();
				if (!n || t.has(n.toLowerCase())) continue;
				t.add(n.toLowerCase()), e.push({
					id: `ev-u-${r.id}`,
					who: "user",
					text: n,
					time: Vt(r.t),
					sortKey: r.t || String(r.id),
					jobId: r.jobId || i.jobId || null
				});
			}
		}
		let o = A?.reports || [];
		for (let t of o.slice(-6)) t?.body && e.push({
			id: `rep-${t.id || t.createdAt || t.stage}`,
			who: "kuro",
			role: "orchestrator",
			authorName: "Kuro",
			authorRole: "Orchestrator",
			text: t.body,
			tag: t.stage ? `Stufe ${t.stage}` : "Bericht",
			state: "running",
			time: Vt(t.createdAt),
			sortKey: t.createdAt || ""
		});
		let l = /* @__PURE__ */ new Set(), u = (t) => {
			if (!t || !t.dialogue) return;
			let n = `${t.jobId || t.refId || ""}:${t.patternKey || ""}:${t.xpDelta || 0}`;
			if (l.has(n)) return;
			l.add(n);
			let r = Number(t.xpDelta || 0) < 0, i = Ve(t.role || "editor"), a = r ? "orchestrator" : t.role || "orchestrator", o = Ve(a);
			e.push({
				id: `xpd-${t.id || n}`,
				who: a === "orchestrator" ? "kuro" : "agent",
				role: a,
				authorName: r ? "Kuro" : i.name,
				authorRole: r ? `Rüge an ${i.name}` : o.role,
				tag: r ? `${t.xpDelta} XP` : `+${t.xpDelta} Bonus-XP`,
				text: t.dialogue,
				xpKind: r ? "penalty" : "bonus",
				xpTech: `${t.patternLabel || t.patternKey || "Muster"}${t.streak ? ` · Serie ×${t.streak}` : ""}`,
				time: Vt(t.createdAt),
				sortKey: (t.createdAt || "zzzz") + "~3",
				jobId: t.jobId || t.refId || null
			});
		};
		for (let e of c?.recentDialogues || []) u(e);
		for (let t of [...i, ...r]) {
			let n = String(t?.type || "");
			if (n === "progression.xp_penalty" || n === "progression.xp_bonus") {
				let e = t.payload && typeof t.payload == "object" ? t.payload : t;
				u({
					id: `ev-${t.id}`,
					role: e.role,
					xpDelta: e.xpDelta,
					dialogue: e.dialogue || e.summary,
					patternKey: e.patternKey,
					patternLabel: e.patternLabel,
					streak: e.streak,
					jobId: e.jobId || t.jobId,
					createdAt: t.t
				});
			} else if (n === "skill.escalated" || n === "skill.forgotten") {
				let r = t.payload && typeof t.payload == "object" ? t.payload : t, i = Ve(r.role || "editor"), a = n === "skill.forgotten";
				e.push({
					id: `ske-${t.id}`,
					who: a ? "kuro" : "agent",
					role: a ? "orchestrator" : r.role || "editor",
					authorName: a ? "Kuro" : i.name,
					authorRole: a ? `Skill-Prüfung · ${i.name}` : i.role,
					tag: a ? "Skill vergessen" : "Skill-Eskalation",
					text: r.summary || `${i.name}: ${r.skillName || "Skill"}`,
					xpKind: a ? "penalty" : "bonus",
					time: Vt(t.t),
					sortKey: (t.t || "zzzz") + "~4",
					jobId: r.jobId || t.jobId || null
				});
			}
		}
		for (let n of s) n?.body && (n.who === "kuro" ? e.push({
			id: n.id,
			who: "kuro",
			role: "orchestrator",
			authorName: "Kuro",
			authorRole: "Orchestrator",
			tag: "Direkt",
			text: n.body,
			state: "complete",
			time: Vt(n.createdAt),
			sortKey: n.createdAt || "zzzz"
		}) : n.status === "sent" && t.has(n.body.toLowerCase()) || e.push({
			id: n.id,
			who: "user",
			text: n.body,
			time: Vt(n.createdAt),
			sortKey: n.createdAt || "zzzz",
			pending: n.status === "sending",
			error: n.error || null
		}));
		return e.sort((e, t) => String(e.sortKey).localeCompare(String(t.sortKey)));
	}, [
		D,
		O,
		j,
		M,
		ne,
		i,
		r,
		A,
		s,
		N,
		c
	]);
	(0, _.useEffect)(() => {
		let e = b.current;
		e && (e.scrollTop = e.scrollHeight);
	}, [re.length, k?.state]);
	let ie = async (t) => {
		let n = String(t || "").trim();
		if (!n || h) return;
		let r = d.trim() ? `${n}\n\nKontext: ${d.trim()}` : n;
		g(!0), u(""), f(""), m(!1);
		try {
			await e.sendOrchestratorChat(r);
		} finally {
			g(!1);
		}
	};
	return /* @__PURE__ */ (0, P.jsxs)("section", {
		className: "panel orch-chat",
		id: "p-orch-chat",
		"aria-label": "Direkt-Chat mit dem Orchestrator",
		children: [
			/* @__PURE__ */ (0, P.jsxs)("div", {
				className: "orch-mission-pin",
				children: [
					/* @__PURE__ */ (0, P.jsxs)("div", {
						className: "orch-pin-top",
						children: [
							/* @__PURE__ */ (0, P.jsx)("span", {
								className: "orch-pin-star",
								"aria-hidden": "true",
								children: "★"
							}),
							/* @__PURE__ */ (0, P.jsx)("h2", {
								className: "orch-pin-title",
								children: A ? `Mission: ${Je(A.scope || A.goal, 80)}` : "Orchestrator · Kuro"
							}),
							/* @__PURE__ */ (0, P.jsx)("span", {
								className: "orch-pin-badge" + (A?.state === "blocked" ? " is-bad" : k ? " is-live" : ""),
								id: "orch-chat-status",
								children: k ? `Aktiv · ${T ? Je(T.name, 14) : "läuft"}` : te.label
							}),
							k ? /* @__PURE__ */ (0, P.jsx)("button", {
								className: "ghost orch-stop-btn",
								type: "button",
								onClick: async () => {
									if (k && globalThis.confirm?.("Laufenden Orchestrator abbrechen?")) try {
										await e.cancelMissionJob(k.id);
									} catch (t) {
										e.showToast("Fehler: " + t.message);
									}
								},
								children: "Stopp"
							}) : null
						]
					}),
					/* @__PURE__ */ (0, P.jsxs)("div", {
						className: "orch-pin-goal",
						title: te.goal,
						children: ["Ziel: ", Je(te.goal, 170)]
					}),
					/* @__PURE__ */ (0, P.jsx)("div", {
						className: "orch-presence",
						"aria-label": "Anwesende Agenten",
						children: ee.length ? ee.map((e) => {
							let t = Ve(e.role);
							return /* @__PURE__ */ (0, P.jsxs)("span", {
								className: "orch-presence-chip",
								title: `${t.name} · ${e.task || e.role}`,
								children: [
									/* @__PURE__ */ (0, P.jsx)(Rt, {
										role: e.role,
										size: 20
									}),
									/* @__PURE__ */ (0, P.jsx)("b", { children: t.name }),
									/* @__PURE__ */ (0, P.jsx)("em", { children: $e(e).label })
								]
							}, e.id);
						}) : /* @__PURE__ */ (0, P.jsx)("span", {
							className: "orch-presence-empty",
							children: "Büro still · Kuro wartet auf den nächsten Auftrag"
						})
					}),
					/* @__PURE__ */ (0, P.jsx)("div", {
						className: "orch-pin-track",
						"aria-label": `Fortschritt ${te.pct}%`,
						children: /* @__PURE__ */ (0, P.jsx)("i", { style: { width: `${Math.max(A ? 10 : 0, te.pct)}%` } })
					})
				]
			}),
			/* @__PURE__ */ (0, P.jsxs)("div", {
				className: "orch-feed",
				ref: b,
				id: "orch-feed",
				children: [re.length ? re.map((t) => /* @__PURE__ */ (0, P.jsxs)("div", {
					className: `orch-row is-${t.who}${t.xpKind ? ` is-xp-dialogue is-${t.xpKind}` : ""}`,
					children: [/* @__PURE__ */ (0, P.jsx)("div", {
						className: "orch-row-avatar",
						children: t.who === "user" ? /* @__PURE__ */ (0, P.jsx)("span", {
							className: "orch-user-av",
							"aria-hidden": "true",
							children: "Du"
						}) : /* @__PURE__ */ (0, P.jsx)(Rt, {
							role: t.role || "orchestrator",
							size: 34
						})
					}), /* @__PURE__ */ (0, P.jsxs)("div", {
						className: "orch-row-main",
						children: [/* @__PURE__ */ (0, P.jsxs)("div", {
							className: "orch-msg-head",
							children: [
								/* @__PURE__ */ (0, P.jsx)("span", {
									className: "orch-msg-author",
									children: t.who === "user" ? "Du" : t.authorName
								}),
								t.authorRole ? /* @__PURE__ */ (0, P.jsxs)("span", {
									className: "orch-msg-subrole",
									children: ["· ", t.authorRole]
								}) : null,
								t.tag ? /* @__PURE__ */ (0, P.jsx)("span", {
									className: "orch-msg-tag",
									children: t.tag
								}) : null,
								/* @__PURE__ */ (0, P.jsx)("span", {
									className: "orch-msg-time",
									children: t.time
								})
							]
						}), /* @__PURE__ */ (0, P.jsxs)("div", {
							className: `orch-bubble is-${t.who}${t.xpKind ? ` is-xp-${t.xpKind}` : ""}`,
							children: [
								/* @__PURE__ */ (0, P.jsx)("div", {
									className: "orch-msg-body",
									children: t.text
								}),
								t.xpTech ? /* @__PURE__ */ (0, P.jsx)("div", {
									className: "orch-xp-callout",
									children: /* @__PURE__ */ (0, P.jsx)("span", {
										className: "orch-xp-tech",
										children: t.xpTech
									})
								}) : null,
								Array.isArray(t.activatedSkills) && t.activatedSkills.length ? /* @__PURE__ */ (0, P.jsxs)("div", {
									className: "orch-skill-activated",
									style: { "--fx-c1": t.activatedSkills[0]?.animationSpec?.primaryColor || "#38bdf8" },
									children: ["⚡ Fähigkeit aktiviert: ", t.activatedSkills.map((e) => `${e.skillName} (Lv.${e.level || 1})`).join(" · ")]
								}) : null,
								t.learningNote ? /* @__PURE__ */ (0, P.jsxs)("div", {
									className: "orch-skill-outcome",
									children: ["✦ ", t.learningNote]
								}) : null,
								t.error ? /* @__PURE__ */ (0, P.jsx)("div", {
									className: "orch-msg-err",
									children: t.error
								}) : null,
								t.jobId && t.who !== "user" ? /* @__PURE__ */ (0, P.jsxs)("button", {
									type: "button",
									className: "orch-dossier-link",
									onClick: () => e.openJobDossier(t.jobId, "orch-chat-input").catch(() => {}),
									children: ["Akte öffnen · ", t.jobId.slice(-6)]
								}) : null
							]
						})]
					})]
				}, t.id)) : /* @__PURE__ */ (0, P.jsxs)("div", {
					className: "orch-welcome",
					children: [/* @__PURE__ */ (0, P.jsxs)("p", {
						className: "orch-welcome-lead",
						children: [
							"Direktkanal zu ",
							/* @__PURE__ */ (0, P.jsx)("strong", { children: "Kuro" }),
							". Eine Frage wird direkt beantwortet, ein kleiner Auftrag geht als einzelner Job raus, und nur echter Strukturbedarf startet eine Mission. Kuro sagt dir, was er daraus macht."
						]
					}), /* @__PURE__ */ (0, P.jsx)("div", {
						className: "orch-starters",
						children: Bt.map((e) => /* @__PURE__ */ (0, P.jsx)("button", {
							type: "button",
							className: "ghost orch-starter",
							onClick: () => u(e),
							children: e
						}, e))
					})]
				}), k ? /* @__PURE__ */ (0, P.jsxs)("div", {
					className: "orch-typing",
					"aria-live": "polite",
					children: [/* @__PURE__ */ (0, P.jsx)("span", { className: "orch-typing-dot" }), /* @__PURE__ */ (0, P.jsx)("span", { children: "Kuro arbeitet aktiv — Antworten erscheinen live" })]
				}) : null]
			}),
			/* @__PURE__ */ (0, P.jsxs)("form", {
				className: "orch-compose",
				id: "orch-chat-form",
				onSubmit: async (e) => {
					e.preventDefault(), await ie(l);
				},
				children: [
					v.pending.length || v.contracts.length ? /* @__PURE__ */ (0, P.jsxs)("div", {
						className: "orch-approvals",
						children: [v.pending.map((e) => /* @__PURE__ */ (0, P.jsxs)("div", {
							className: "orch-approval",
							children: [
								/* @__PURE__ */ (0, P.jsxs)("div", {
									className: "orch-approval-head",
									children: [/* @__PURE__ */ (0, P.jsx)("b", { children: "Zugriff nötig" }), /* @__PURE__ */ (0, P.jsxs)("span", { children: [
										e.workspace || "/project",
										" · ",
										e.commandKey
									] })]
								}),
								/* @__PURE__ */ (0, P.jsx)("p", { children: e.reason || "Ich brauche diesen Befehl, um den nächsten Schritt auszuführen." }),
								/* @__PURE__ */ (0, P.jsxs)("details", { children: [/* @__PURE__ */ (0, P.jsx)("summary", { children: "Befehl anzeigen" }), /* @__PURE__ */ (0, P.jsx)("code", { children: e.command })] }),
								/* @__PURE__ */ (0, P.jsxs)("div", {
									className: "orch-approval-actions",
									children: [
										/* @__PURE__ */ (0, P.jsx)("button", {
											type: "button",
											className: "primary",
											onClick: () => C(e.id, "allow", "once"),
											children: "Einmal erlauben"
										}),
										/* @__PURE__ */ (0, P.jsxs)("button", {
											type: "button",
											onClick: () => C(e.id, "allow", "always"),
											children: ["Dauerhaft für ", e.commandKey]
										}),
										/* @__PURE__ */ (0, P.jsx)("button", {
											type: "button",
											className: "danger",
											onClick: () => C(e.id, "deny"),
											children: "Ablehnen"
										})
									]
								})
							]
						}, e.id)), v.contracts.map((e) => /* @__PURE__ */ (0, P.jsxs)("div", {
							className: "orch-approval is-contract",
							children: [
								/* @__PURE__ */ (0, P.jsxs)("div", {
									className: "orch-approval-head",
									children: [/* @__PURE__ */ (0, P.jsx)("b", { children: "Arbeitsregel anpassen?" }), /* @__PURE__ */ (0, P.jsx)("span", { children: e.impact?.workShape || "Mission" })]
								}),
								/* @__PURE__ */ (0, P.jsx)("p", { children: e.reason }),
								/* @__PURE__ */ (0, P.jsxs)("div", {
									className: "orch-approval-actions",
									children: [/* @__PURE__ */ (0, P.jsx)("button", {
										type: "button",
										className: "primary",
										onClick: () => w(e.id, "allow"),
										children: "Anpassung erlauben"
									}), /* @__PURE__ */ (0, P.jsx)("button", {
										type: "button",
										className: "danger",
										onClick: () => w(e.id, "deny"),
										children: "Ablehnen"
									})]
								})
							]
						}, e.id))]
					}) : null,
					p ? /* @__PURE__ */ (0, P.jsx)("input", {
						type: "text",
						className: "orch-context-input",
						placeholder: "Optionaler Kontext / Datei-Hinweis …",
						value: d,
						onChange: (e) => f(e.target.value)
					}) : null,
					/* @__PURE__ */ (0, P.jsx)("textarea", {
						id: "orch-chat-input",
						rows: 2,
						maxLength: 4e3,
						placeholder: k ? "Direkt an Kuro senden (Scope anpassen, nachfragen) …" : "Nachricht oder Auftrag …",
						value: l,
						onChange: (e) => u(e.target.value),
						onKeyDown: (e) => {
							e.key === "Enter" && !e.shiftKey && (e.preventDefault(), ie(l));
						},
						disabled: T?.state !== void 0 && T.state !== "active"
					}),
					/* @__PURE__ */ (0, P.jsxs)("div", {
						className: "orch-compose-bar",
						children: [
							/* @__PURE__ */ (0, P.jsxs)("button", {
								type: "button",
								className: "orch-ctx-btn" + (p ? " on" : ""),
								onClick: () => m((e) => !e),
								children: ["Kontext ", p ? "▴" : "▾"]
							}),
							/* @__PURE__ */ (0, P.jsx)("span", {
								className: "orch-compose-hint",
								children: k ? "Sendet direkt in die laufende Mission" : "Enter startet · Shift+Enter Umbruch"
							}),
							/* @__PURE__ */ (0, P.jsx)("button", {
								className: "primary orch-send-btn",
								type: "submit",
								id: "orch-chat-send",
								disabled: h || !l.trim(),
								"aria-label": k ? "Senden" : "Starten",
								title: k ? "Nachricht senden" : "Auftrag starten",
								children: /* @__PURE__ */ (0, P.jsx)("svg", {
									width: "16",
									height: "16",
									viewBox: "0 0 18 18",
									fill: "none",
									"aria-hidden": "true",
									children: /* @__PURE__ */ (0, P.jsx)("path", {
										d: "M15.8 2.2 7.6 10.4M15.8 2.2l-4.6 13.6-3.6-5.4L2.2 6.8l13.6-4.6Z",
										stroke: "currentColor",
										strokeWidth: "1.7",
										strokeLinecap: "round",
										strokeLinejoin: "round"
									})
								})
							})
						]
					})
				]
			})
		]
	});
}
// factory/web/VirtualList.jsx
var Ut = typeof window < "u" ? _.useLayoutEffect : _.useEffect, Wt = 10;
function Gt({ items: e = [], itemHeight: t = 44, threshold: n = 40, overscan: r = 4, id: i, className: a = "", ariaLive: o, role: s, empty: c = null, header: l = null, renderItem: u, getKey: d, preserveScrollOnPrepend: f = !1, resetKey: p = "", scrollToTopSeq: m = 0, onScrollLockChange: h, onPrependedWhileLocked: g }) {
	let v = (0, _.useRef)(null), y = (0, _.useRef)(0), x = (0, _.useRef)(!1), S = (0, _.useRef)(null), C = (0, _.useRef)(p), w = (0, _.useRef)(m), [T, E] = (0, _.useState)(0), [D, O] = (0, _.useState)(320), k = (e, t) => d ? d(e, t) : e?.id ?? t;
	(0, _.useEffect)(() => {
		let e = v.current;
		if (!e) return;
		let t = () => {
			let t = Number(e.clientHeight || 0);
			t > 0 && O(t);
		};
		if (t(), typeof ResizeObserver == "function") {
			let n = new ResizeObserver(t);
			return n.observe(e), () => n.disconnect();
		}
	}, []), Ut(() => {
		let n = v.current;
		if (!n) return;
		if (C.current !== p || w.current !== m) {
			C.current = p, w.current = m, n.scrollTop = 0, y.current = 0, E(0), x.current && (x.current = !1, h?.(!1)), S.current = e.length ? k(e[0], 0) : null;
			return;
		}
		let r = e.length ? k(e[0], 0) : null;
		if (f && x.current && S.current !== null && r !== null && r !== S.current) {
			let r = e.findIndex((e, t) => k(e, t) === S.current);
			if (r > 0) {
				let e = r * t, i = (y.current || n.scrollTop || 0) + e;
				n.scrollTop = i, y.current = i, E(i), g?.(r);
			}
		}
		S.current = r;
	}, [
		e,
		t,
		f,
		p,
		m
	]);
	let A = b({
		itemCount: e.length,
		itemHeight: t,
		scrollTop: T,
		viewportHeight: D,
		overscan: r,
		threshold: n
	}), ee = e.slice(A.startIndex, A.endIndex);
	return /* @__PURE__ */ (0, P.jsxs)("div", {
		ref: v,
		id: i,
		className: a,
		"aria-live": o,
		role: s,
		"data-virtualized": A.virtualized ? "1" : "0",
		"data-total-items": e.length,
		onScroll: (t) => {
			let r = t.currentTarget.scrollTop || 0;
			if (y.current = r, (e.length > n || T !== 0) && E(r), f) {
				let e = r > Wt;
				e !== x.current && (x.current = e, h?.(e));
			}
		},
		children: [l, e.length === 0 ? c : /* @__PURE__ */ (0, P.jsxs)(P.Fragment, { children: [
			A.topPx > 0 ? /* @__PURE__ */ (0, P.jsx)("div", {
				className: "virt-spacer",
				style: { height: `${A.topPx}px` },
				"aria-hidden": "true"
			}) : null,
			ee.map((e, t) => {
				let n = A.startIndex + t, r = d ? d(e, n) : n;
				return /* @__PURE__ */ (0, P.jsx)(_.Fragment, { children: u(e, n) }, r);
			}),
			A.bottomPx > 0 ? /* @__PURE__ */ (0, P.jsx)("div", {
				className: "virt-spacer",
				style: { height: `${A.bottomPx}px` },
				"aria-hidden": "true"
			}) : null
		] })]
	});
}
// factory/web/SessionsPanel.jsx
function z({ store: e }) {
	let { sessions: t, jobs: n, selectedSessionId: r } = x(e, e.selectors.sessions), [i, a] = (0, _.useState)(""), o = t.filter((e) => e.state === "active").length, s = t.filter((e) => e.state !== "active").length, c = (e) => n.filter((t) => t.sessionId === e).slice(0, 4);
	return /* @__PURE__ */ (0, P.jsxs)("section", {
		className: "panel chats",
		id: "p-chats",
		children: [
			/* @__PURE__ */ (0, P.jsxs)("div", {
				className: "phead",
				children: [/* @__PURE__ */ (0, P.jsx)("h2", { children: "Sessions" }), /* @__PURE__ */ (0, P.jsxs)("span", {
					className: "hint",
					id: "chat-count",
					children: [
						t.length,
						" · ",
						o,
						" aktiv · ",
						s,
						" Archiv"
					]
				})]
			}),
			/* @__PURE__ */ (0, P.jsx)(Gt, {
				id: "chats",
				className: "chatlist",
				items: t,
				itemHeight: 84,
				threshold: 35,
				getKey: (e) => e.id,
				empty: /* @__PURE__ */ (0, P.jsx)("div", {
					className: "chat-empty",
					children: "Noch keine Session. Unten eine anlegen oder einfach einen Auftrag senden — die Session entsteht automatisch."
				}),
				renderItem: (t) => {
					let n = c(t.id), i = Math.max(0, Number(t.jobs || 0) - n.length);
					return /* @__PURE__ */ (0, P.jsxs)("div", {
						className: "chat" + (t.id === r ? " on" : ""),
						"data-session": t.id,
						role: "button",
						tabIndex: 0,
						onClick: () => e.selectSession(t.id),
						onKeyDown: (n) => {
							(n.key === "Enter" || n.key === " ") && (n.preventDefault(), e.selectSession(t.id));
						},
						children: [
							/* @__PURE__ */ (0, P.jsxs)("div", {
								className: "chat-top",
								children: [/* @__PURE__ */ (0, P.jsx)("span", {
									className: "chat-name",
									children: t.name
								}), /* @__PURE__ */ (0, P.jsx)("span", {
									className: "chat-meta",
									children: t.state === "active" ? "aktiv" : `Archiv ${t.archivedAt ? de(t.archivedAt) : "?"} · ${t.purgeAfter ? `${t.daysLeft ?? 0} T` : "ohne Frist"}`
								})]
							}),
							/* @__PURE__ */ (0, P.jsxs)("div", {
								className: "chat-meta",
								children: [
									t.project || "ohne Projekt",
									" · ",
									Number(t.jobs || 0),
									" Turns · ",
									ue(t.updatedAt)
								]
							}),
							n.length ? /* @__PURE__ */ (0, P.jsx)("div", {
								className: "chat-turns",
								children: n.map((t) => /* @__PURE__ */ (0, P.jsxs)("div", {
									className: "chat-turn",
									"data-turn": t.id,
									role: "button",
									tabIndex: 0,
									onClick: (n) => {
										n.stopPropagation(), e.openJobDossier(t.id).catch((t) => e.showToast("Akte nicht lesbar: " + t.message));
									},
									onKeyDown: (n) => {
										(n.key === "Enter" || n.key === " ") && (n.preventDefault(), n.stopPropagation(), e.openJobDossier(t.id).catch((t) => e.showToast("Akte nicht lesbar: " + t.message)));
									},
									children: [
										/* @__PURE__ */ (0, P.jsx)("span", {
											className: "role",
											children: t.role
										}),
										/* @__PURE__ */ (0, P.jsx)("span", {
											className: "task",
											children: String(t.task || "").replace(/\s+/g, " ").slice(0, 64) || "—"
										}),
										/* @__PURE__ */ (0, P.jsxs)("span", {
											className: "state",
											children: [Pe(t), t.exit === null || t.exit === void 0 ? "" : ` ${t.exit}`]
										})
									]
								}, t.id))
							}) : null,
							i > 0 ? /* @__PURE__ */ (0, P.jsxs)("div", {
								className: "chat-meta",
								children: [
									"+",
									i,
									" ältere Turns"
								]
							}) : null
						]
					});
				}
			}),
			/* @__PURE__ */ (0, P.jsxs)("form", {
				className: "chatnew",
				id: "chat-new",
				onSubmit: async (t) => {
					t.preventDefault();
					let n = i.trim();
					if (!n) document.getElementById("chat-name")?.focus();
					else try {
						await e.createSession({ name: n }), a("");
					} catch (t) {
						e.showToast("Fehler: " + t.message);
					}
				},
				children: [/* @__PURE__ */ (0, P.jsx)("input", {
					id: "chat-name",
					placeholder: "neue Session — Name",
					maxLength: 80,
					autoComplete: "off",
					required: !0,
					value: i,
					onChange: (e) => a(e.target.value)
				}), /* @__PURE__ */ (0, P.jsx)("button", {
					className: "primary",
					type: "submit",
					children: "anlegen"
				})]
			})
		]
	});
}
// factory/web/MissionPanel.jsx
var Kt = [
	"queued",
	"running",
	"waiting"
], qt = /* @__PURE__ */ new Set([
	"complete",
	"blocked",
	"failed",
	"invalid_contract",
	"running",
	"waiting"
]);
function Jt(e) {
	let t = Number(e);
	if (!Number.isFinite(t) || t <= 0) return "—";
	if (t < 1e3) return t + " ms";
	let n = Math.round(t / 1e3);
	if (n < 60) return n + " s";
	let r = Math.floor(n / 60);
	return r < 60 ? r + " m " + n % 60 + " s" : Math.floor(r / 60) + " h " + r % 60 + " m";
}
function Yt(e, t = 420) {
	let n = String(e || "").replace(/\s+/g, " ").trim();
	return n.length > t ? n.slice(0, t - 1) + "…" : n;
}
function Xt(e, t) {
	let n = (e) => e && Kt.includes(e.state), r = e?.stages?.[Math.max(0, Number(e.stageIndex) || 0)], i = r?.jobId ? t.find((e) => e.id === r.jobId) : null;
	return n(i) ? i.id : t.find((t) => t.role === "orchestrator" && n(t) && (!e?.sessionId || t.sessionId === e.sessionId))?.id || "";
}
function Zt({ store: e }) {
	let { missions: t, jobs: n, progression: r } = x(e, e.selectors.mission), [i, a] = (0, _.useState)(""), o = t?.current || null, s = o ? Xt(o, n) : "", c = o?.stages || [], l = c.length, u = Math.min(Math.max(0, Number(o?.stageIndex) || 0), Math.max(0, l - 1)), d = (o?.reports || []).slice(-10).reverse(), f = String(o?.goal || "").replace(/\s+/g, " ").trim(), p = o ? o.scope ? `${o.scope} — ${f}` : f : "";
	return /* @__PURE__ */ (0, P.jsxs)("section", {
		className: "panel mission",
		id: "p-mission",
		"data-job": s,
		children: [
			/* @__PURE__ */ (0, P.jsxs)("div", {
				className: "phead",
				children: [/* @__PURE__ */ (0, P.jsx)("h2", { children: "Mission" }), /* @__PURE__ */ (0, P.jsx)("span", {
					className: "hint",
					id: "mission-meta",
					children: o ? `${o.state || "—"} · ${o.workShape || "standard"} · Revision ${o.revision || 1} · Stufe ${u + 1}/${l}${o.replanPending ? " · Neuplanung läuft" : ""}` : t ? `${t.running || 0} laufen · ${t.blocked || 0} blockiert` : "keine Daten"
				})]
			}),
			/* @__PURE__ */ (0, P.jsxs)("div", {
				className: "mission-body",
				children: [
					/* @__PURE__ */ (0, P.jsx)("div", {
						className: "mission-goal" + (o?.state === "blocked" ? " bad" : ""),
						id: "mission-goal",
						title: p.slice(0, 2e3),
						children: o ? Yt(p) : "Keine Mission. Ein Orchestrator-Auftrag startet eine."
					}),
					o && c.length ? /* @__PURE__ */ (0, P.jsx)("div", {
						className: "mission-track",
						"aria-label": "Stufenfortschritt",
						children: c.map((e, t) => {
							let n = String(e.state || "pending"), r = qt.has(n) ? n : n === "complete_with_errors" ? "failed" : "pending";
							return /* @__PURE__ */ (0, P.jsx)("span", {
								className: `mission-step ${r}${t === u ? " current" : ""}`,
								title: `${e.stage || "Stufe " + (t + 1)}: ${n}`
							}, (e.stage || "s") + "-" + t);
						})
					}) : null,
					/* @__PURE__ */ (0, P.jsxs)("div", {
						className: "mission-grid",
						children: [/* @__PURE__ */ (0, P.jsxs)("div", {
							className: "mission-col",
							children: [/* @__PURE__ */ (0, P.jsx)("div", {
								className: "label",
								children: "Stufen"
							}), /* @__PURE__ */ (0, P.jsx)("div", {
								className: "mission-stages",
								id: "mission-stages",
								children: o ? c.length ? c.map((e, t) => {
									let i = String(e.state || "pending"), a = qt.has(i) ? i : i === "complete_with_errors" ? "failed" : "", s = e.jobId ? n.find((t) => t.id === e.jobId) : null, c = Array.isArray(s?.activatedSkills) && s.activatedSkills.length ? s.activatedSkills : (r?.recentActivations || []).filter((t) => e.jobId && t.jobId === e.jobId), l = (r?.recentImpulses || []).find((t) => e.jobId && t.jobId === e.jobId || t.missionId && o.id && t.missionId === o.id && t.summary);
									return /* @__PURE__ */ (0, P.jsxs)(_.Fragment, { children: [
										/* @__PURE__ */ (0, P.jsxs)("div", {
											className: "mission-stage",
											children: [
												/* @__PURE__ */ (0, P.jsx)("span", {
													className: "name",
													children: e.stage || "—"
												}),
												/* @__PURE__ */ (0, P.jsx)("span", {
													className: "dur",
													children: Jt(e.durationMs)
												}),
												/* @__PURE__ */ (0, P.jsx)("span", {
													className: `badge ${a}`,
													children: i
												})
											]
										}),
										e.error ? /* @__PURE__ */ (0, P.jsx)("div", {
											className: "mission-error",
											children: e.error
										}) : null,
										e.report ? /* @__PURE__ */ (0, P.jsx)("div", {
											className: "mission-report",
											children: String(e.report).slice(0, 300)
										}) : null,
										c.length ? /* @__PURE__ */ (0, P.jsxs)("div", {
											className: "orch-skill-activated",
											style: { "--fx-c1": c[0]?.animationSpec?.primaryColor || "#38bdf8" },
											children: ["⚡ Fähigkeit aktiviert: ", c.map((e) => `${e.skillName} (Lv.${e.level || 1})`).join(" · ")]
										}) : null,
										l?.summary ? /* @__PURE__ */ (0, P.jsxs)("div", {
											className: "mission-skill-note",
											children: ["✦ ", l.summary]
										}) : null
									] }, e.stage || t);
								}) : /* @__PURE__ */ (0, P.jsx)("div", {
									className: "mission-empty",
									children: "keine Stufen erfasst"
								}) : null
							})]
						}), /* @__PURE__ */ (0, P.jsxs)("div", {
							className: "mission-col",
							children: [/* @__PURE__ */ (0, P.jsx)("div", {
								className: "label",
								children: "Zwischenberichte"
							}), /* @__PURE__ */ (0, P.jsx)("div", {
								className: "mission-reports",
								id: "mission-reports",
								children: o ? d.length ? d.map((e, t) => /* @__PURE__ */ (0, P.jsxs)("div", {
									className: "mission-report",
									children: [
										/* @__PURE__ */ (0, P.jsxs)("span", {
											className: "who",
											children: [
												String(e.createdAt || "").slice(11, 19),
												" · ",
												e.stage || "—"
											]
										}),
										" ",
										e.body || ""
									]
								}, e.id || t)) : /* @__PURE__ */ (0, P.jsx)("div", {
									className: "mission-empty",
									children: "noch kein Zwischenbericht"
								}) : null
							})]
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, P.jsxs)("form", {
				className: "mission-control",
				id: "mission-control",
				onSubmit: async (t) => {
					t.preventDefault();
					let n = i.trim();
					if (!s) e.showToast("Kein aktiver Orchestrator");
					else if (!n) document.getElementById("mission-message")?.focus();
					else try {
						await e.sendMissionMessage(s, n), a("");
					} catch (t) {
						e.showToast("Fehler: " + t.message);
					}
				},
				children: [
					/* @__PURE__ */ (0, P.jsx)("input", {
						id: "mission-message",
						placeholder: "Nachricht an den Orchestrator — Scope ändern, nachfragen",
						autoComplete: "off",
						maxLength: 4e3,
						disabled: !s,
						value: i,
						onChange: (e) => a(e.target.value)
					}),
					/* @__PURE__ */ (0, P.jsx)("button", {
						className: "primary",
						type: "submit",
						id: "mission-send",
						disabled: !s,
						children: "senden"
					}),
					o?.state === "blocked" ? /* @__PURE__ */ (0, P.jsx)("button", {
						className: "primary",
						type: "button",
						id: "mission-resume",
						onClick: async () => {
							if (o?.id) try {
								await e.resumeMission(o.id);
							} catch (t) {
								e.showToast("Fehler: " + t.message);
							}
						},
						children: "fortsetzen"
					}) : null,
					/* @__PURE__ */ (0, P.jsx)("button", {
						className: "ghost",
						type: "button",
						id: "mission-cancel",
						disabled: !s,
						onClick: async () => {
							if (!s) e.showToast("Kein aktiver Orchestrator");
							else if (globalThis.confirm?.("Laufenden Orchestrator abbrechen? Die Kind-Jobs bleiben sichtbar.")) try {
								await e.cancelMissionJob(s);
							} catch (t) {
								e.showToast("Fehler: " + t.message);
							}
						},
						children: "abbrechen"
					})
				]
			})
		]
	});
}
// factory/web/LedgerPanel.jsx
function Qt({ store: e }) {
	let { jobs: t, progression: n } = x(e, e.selectors.ledger), r = (0, _.useMemo)(() => {
		let e = /* @__PURE__ */ new Map();
		for (let t of n?.recentImpulses || []) t?.jobId && !e.has(t.jobId) && e.set(t.jobId, t);
		return e;
	}, [n]);
	return /* @__PURE__ */ (0, P.jsxs)("section", {
		className: "panel ledger",
		id: "p-ledger",
		children: [
			/* @__PURE__ */ (0, P.jsxs)("div", {
				className: "phead",
				children: [
					/* @__PURE__ */ (0, P.jsx)("h2", { children: "Vorgänge" }),
					/* @__PURE__ */ (0, P.jsx)("div", {
						className: "pact",
						children: /* @__PURE__ */ (0, P.jsx)("button", {
							className: "ghost",
							id: "jobtable-open",
							type: "button",
							onClick: () => e.openJobTableDossier("jobtable-open"),
							children: "tabelle"
						})
					}),
					/* @__PURE__ */ (0, P.jsx)("span", {
						className: "hint",
						children: "Klick öffnet die Akte"
					})
				]
			}),
			/* @__PURE__ */ (0, P.jsx)(Gt, {
				id: "jobs",
				className: "rows",
				items: t,
				itemHeight: 46,
				threshold: 40,
				getKey: (e) => e.id,
				empty: /* @__PURE__ */ (0, P.jsx)("div", {
					className: "row",
					children: /* @__PURE__ */ (0, P.jsx)("span", {
						className: "id",
						children: "noch keine Vorgänge"
					})
				}),
				renderItem: (t) => {
					let n = Me(t), i = $e(t), a = r.get(t.id) || (t.sourceJobId ? r.get(t.sourceJobId) : null);
					return /* @__PURE__ */ (0, P.jsxs)("div", {
						className: "row",
						role: "button",
						tabIndex: 0,
						"data-job": t.id,
						onClick: () => e.openJobDossier(t.id).catch((t) => e.showToast("Akte nicht lesbar: " + t.message)),
						onKeyDown: (n) => {
							(n.key === "Enter" || n.key === " ") && (n.preventDefault(), e.openJobDossier(t.id).catch((t) => e.showToast("Akte nicht lesbar: " + t.message)));
						},
						children: [
							/* @__PURE__ */ (0, P.jsxs)("span", {
								className: "who",
								children: [
									/* @__PURE__ */ (0, P.jsx)(Rt, {
										role: t.role,
										size: 20
									}),
									/* @__PURE__ */ (0, P.jsx)("span", {
										className: "role",
										children: t.role
									}),
									/* @__PURE__ */ (0, P.jsx)("span", {
										className: "ledger-step-tag",
										title: `Arbeitsschritt: ${i.label}`,
										children: i.label
									}),
									String(t.jobKind || "work") === "skill_outjob" ? /* @__PURE__ */ (0, P.jsx)("span", {
										className: "ledger-outjob-tag",
										children: "⚒ Outjob"
									}) : null,
									Array.isArray(t.activatedSkills) && t.activatedSkills.length ? /* @__PURE__ */ (0, P.jsxs)("span", {
										className: "ledger-act-tag",
										children: [
											"⚡ ",
											t.activatedSkills.length,
											" Fähigkeit aktiviert"
										]
									}) : null
								]
							}),
							/* @__PURE__ */ (0, P.jsxs)("span", {
								className: "id",
								title: a?.summary || t.task || t.id,
								children: [t.id, a?.summary ? /* @__PURE__ */ (0, P.jsxs)("span", {
									className: "ledger-learn-line",
									children: ["✦ ", a.summary]
								}) : null]
							}),
							/* @__PURE__ */ (0, P.jsx)("span", {
								className: "time",
								children: me(t)
							}),
							/* @__PURE__ */ (0, P.jsxs)("span", {
								className: `badge ${n}`,
								children: [n, t.exit === null || t.exit === void 0 ? "" : ` ${t.exit}`]
							})
						]
					});
				}
			}),
			/* @__PURE__ */ (0, P.jsxs)("div", {
				className: "hints",
				children: [
					/* @__PURE__ */ (0, P.jsx)("b", { children: "1" }),
					" Netz · ",
					/* @__PURE__ */ (0, P.jsx)("b", { children: "c" }),
					" Chat · ",
					/* @__PURE__ */ (0, P.jsx)("b", { children: "2" }),
					" Vorgänge · ",
					/* @__PURE__ */ (0, P.jsx)("b", { children: "3" }),
					" Forum · ",
					/* @__PURE__ */ (0, P.jsx)("b", { children: "4" }),
					" Strom · ",
					/* @__PURE__ */ (0, P.jsx)("b", { children: "5" }),
					" Schlüssel · ",
					/* @__PURE__ */ (0, P.jsx)("b", { children: "/" }),
					" Auftrag · ",
					/* @__PURE__ */ (0, P.jsx)("b", { children: "p" }),
					" Pause · ",
					/* @__PURE__ */ (0, P.jsx)("b", { children: "r" }),
					" Neu"
				]
			})
		]
	});
}
// factory/web/BoardPanel.jsx
function $t(e) {
	let t = String(e || "").trim();
	if (!t || t === "main") return "Leitstand";
	let n = se(t);
	return n && n !== t ? `${n} (${t})` : t;
}
function en({ store: e }) {
	let { threads: t, statuses: n } = x(e, e.selectors.board), [r, i] = (0, _.useState)("all"), [a, o] = (0, _.useState)(""), [s, c] = (0, _.useState)(!1), l = (0, _.useMemo)(() => t.slice().reverse(), [t]), u = (0, _.useMemo)(() => {
		let e = 0, t = 0, n = 0;
		for (let r of l) r.status === "closed" ? n += 1 : e += 1, r.pings?.length && (t += 1);
		return {
			all: l.length,
			open: e,
			pings: t,
			closed: n
		};
	}, [l]), d = (0, _.useMemo)(() => {
		let e = a.trim().toLowerCase();
		return l.filter((t) => r === "open" && t.status === "closed" || r === "closed" && t.status !== "closed" || r === "pings" && (!t.pings || !t.pings.length) ? !1 : !e || [
			t.title,
			t.author,
			se(t.author),
			...(t.pings || []).map((e) => e.role),
			...(t.comments || []).slice(-3).map((e) => `${e.author} ${e.body}`)
		].join(" ").toLowerCase().includes(e));
	}, [
		l,
		r,
		a
	]), f = /* @__PURE__ */ (0, P.jsxs)("div", {
		className: "board-status-wrap",
		children: [/* @__PURE__ */ (0, P.jsxs)("button", {
			type: "button",
			className: `board-status-toggle ${s ? "is-open" : ""}`,
			onClick: () => c((e) => !e),
			"aria-expanded": s ? "true" : "false",
			children: [
				/* @__PURE__ */ (0, P.jsxs)("span", {
					className: "board-status-label",
					children: [/* @__PURE__ */ (0, P.jsx)("b", { children: "Team-Status" }), /* @__PURE__ */ (0, P.jsx)("span", { children: n.length ? `${n.length} Rollen aktiv` : "noch kein Statusbericht" })]
				}),
				/* @__PURE__ */ (0, P.jsx)("span", {
					className: "board-status-dots",
					"aria-hidden": "true",
					children: n.slice(0, 6).map((e, t) => /* @__PURE__ */ (0, P.jsx)("span", {
						className: `board-role-pill state-${String(e.state || "idle").toLowerCase()}`,
						children: se(e.role) || e.role
					}, e.role || t))
				}),
				/* @__PURE__ */ (0, P.jsx)("span", {
					className: "board-status-chevron",
					children: s ? "▲" : "▼"
				})
			]
		}), s ? /* @__PURE__ */ (0, P.jsx)("div", {
			className: "board-status-list",
			children: n.length ? n.slice(0, 8).map((e, t) => /* @__PURE__ */ (0, P.jsxs)("div", {
				className: "statusline",
				children: [
					/* @__PURE__ */ (0, P.jsx)(Rt, {
						role: e.role,
						size: 18
					}),
					/* @__PURE__ */ (0, P.jsx)("b", { children: $t(e.role) }),
					/* @__PURE__ */ (0, P.jsx)("span", {
						className: "status-state",
						children: e.state
					}),
					/* @__PURE__ */ (0, P.jsx)("span", {
						className: "status-summary",
						children: e.summary
					}),
					e.openTasks?.length ? /* @__PURE__ */ (0, P.jsxs)("span", {
						className: "status-open",
						children: ["offen: ", e.openTasks.join(" · ")]
					}) : null
				]
			}, e.role || t)) : /* @__PURE__ */ (0, P.jsx)("div", {
				className: "statusline",
				children: "Board-Status leer. Beim nächsten Lauf schreibt der Agent ihn."
			})
		}) : null]
	});
	return /* @__PURE__ */ (0, P.jsxs)("section", {
		className: "panel board",
		id: "p-board",
		children: [
			/* @__PURE__ */ (0, P.jsxs)("div", {
				className: "phead",
				children: [/* @__PURE__ */ (0, P.jsx)("h2", { children: "Forum" }), /* @__PURE__ */ (0, P.jsxs)("span", {
					className: "hint",
					id: "board-count",
					children: [
						l.length,
						" Threads · ",
						u.open,
						" offen"
					]
				})]
			}),
			/* @__PURE__ */ (0, P.jsxs)("div", {
				className: "board-toolbar",
				children: [/* @__PURE__ */ (0, P.jsx)("div", {
					className: "board-filters",
					role: "tablist",
					"aria-label": "Forum filtern",
					children: [
						{
							id: "all",
							label: "Alle",
							count: u.all
						},
						{
							id: "open",
							label: "Offen",
							count: u.open
						},
						{
							id: "pings",
							label: "Pings",
							count: u.pings
						},
						{
							id: "closed",
							label: "Ergebnis",
							count: u.closed
						}
					].map((e) => /* @__PURE__ */ (0, P.jsxs)("button", {
						type: "button",
						role: "tab",
						"aria-selected": r === e.id ? "true" : "false",
						className: `chip ${r === e.id ? "on" : ""}`,
						onClick: () => i(e.id),
						children: [
							e.label,
							" ",
							/* @__PURE__ */ (0, P.jsx)("span", {
								className: "board-chip-n",
								children: e.count
							})
						]
					}, e.id))
				}), /* @__PURE__ */ (0, P.jsxs)("div", {
					className: "board-search-wrap",
					children: [/* @__PURE__ */ (0, P.jsx)("input", {
						type: "search",
						className: "board-search",
						value: a,
						onChange: (e) => o(e.target.value),
						placeholder: "Themen, Rollen oder Text filtern…",
						"aria-label": "Forum durchsuchen"
					}), a ? /* @__PURE__ */ (0, P.jsx)("button", {
						type: "button",
						className: "board-search-clear",
						onClick: () => o(""),
						"aria-label": "Filter leeren",
						children: "×"
					}) : null]
				})]
			}),
			/* @__PURE__ */ (0, P.jsx)(Gt, {
				id: "threads",
				items: d,
				itemHeight: 156,
				threshold: 30,
				header: f,
				getKey: (e) => e.id,
				empty: /* @__PURE__ */ (0, P.jsx)("div", {
					className: "thread is-empty",
					children: /* @__PURE__ */ (0, P.jsx)("div", {
						className: "meta",
						children: l.length ? "Keine Threads passend zum aktuellen Filter." : "Forum leer. Offene Punkte und Rückfragen gehören hierher."
					})
				}),
				renderItem: (t) => {
					let n = t.status === "closed" ? "ergebnis" : t.comments?.length ? "antwort" : "frage", r = t.comments || [], i = r.length, a = i ? r[i - 1] : null, o = Math.max(0, i - 1);
					return /* @__PURE__ */ (0, P.jsxs)("div", {
						className: `thread is-${n}`,
						role: "button",
						tabIndex: 0,
						"data-thread": t.id,
						onClick: () => e.openThreadDossier(t.id).catch((t) => e.showToast("Thread nicht lesbar: " + t.message)),
						onKeyDown: (n) => {
							(n.key === "Enter" || n.key === " ") && (n.preventDefault(), e.openThreadDossier(t.id).catch((t) => e.showToast("Thread nicht lesbar: " + t.message)));
						},
						children: [
							/* @__PURE__ */ (0, P.jsxs)("div", {
								className: "who",
								children: [
									/* @__PURE__ */ (0, P.jsx)(Rt, {
										role: t.author,
										size: 22
									}),
									/* @__PURE__ */ (0, P.jsx)("span", {
										className: "thread-author",
										children: $t(t.author)
									}),
									/* @__PURE__ */ (0, P.jsx)("span", {
										className: "meta",
										children: String(t.createdAt || "").slice(11, 16) || "—"
									}),
									/* @__PURE__ */ (0, P.jsx)("span", {
										className: `thread-tag ${n}`,
										children: n
									})
								]
							}),
							/* @__PURE__ */ (0, P.jsx)("h3", { children: t.title }),
							a ? /* @__PURE__ */ (0, P.jsxs)("div", {
								className: "comment thread-latest-comment",
								children: [/* @__PURE__ */ (0, P.jsx)(Rt, {
									role: a.author,
									size: 18
								}), /* @__PURE__ */ (0, P.jsxs)("div", {
									className: "txt",
									children: [
										/* @__PURE__ */ (0, P.jsx)("b", { children: $t(a.author) }),
										/* @__PURE__ */ (0, P.jsx)("span", { children: a.body }),
										o > 0 ? /* @__PURE__ */ (0, P.jsxs)("span", {
											className: "thread-more-replies",
											children: [
												"+",
												o,
												" ",
												o === 1 ? "frühere Antwort" : "frühere Antworten"
											]
										}) : null
									]
								})]
							}) : null,
							t.pings?.length ? /* @__PURE__ */ (0, P.jsx)("div", {
								className: "receipt-strip",
								"aria-label": "Zustellung",
								children: t.pings.map((e) => {
									let n = (t.receipts || {})[e.role] || {}, r = n.answeredAt ? "done" : n.seenAt ? "seen" : n.fetchedAt ? "fetched" : "open", i = {
										open: "zugestellt",
										fetched: "abgerufen",
										seen: "gelesen",
										done: "geantwortet"
									}[r];
									return /* @__PURE__ */ (0, P.jsxs)("span", {
										className: `ping ${r}`,
										children: [
											/* @__PURE__ */ (0, P.jsx)("i", { "aria-hidden": "true" }),
											/* @__PURE__ */ (0, P.jsx)("span", { children: e.role }),
											/* @__PURE__ */ (0, P.jsx)("span", {
												className: "ping-state",
												children: i
											})
										]
									}, e.role);
								})
							}) : null,
							/* @__PURE__ */ (0, P.jsxs)("div", {
								className: "thread-foot",
								children: [
									/* @__PURE__ */ (0, P.jsxs)("span", { children: [
										i,
										" ",
										i === 1 ? "Antwort" : "Antworten"
									] }),
									t.pings?.length ? /* @__PURE__ */ (0, P.jsxs)("span", { children: ["· ", t.pings.map((e) => "@" + e.role).join(" ")] }) : null,
									/* @__PURE__ */ (0, P.jsxs)("span", {
										className: "open" + (t.status === "closed" ? " closed" : ""),
										children: [t.status === "closed" ? "Ergebnis" : "Offen", " →"]
									})
								]
							})
						]
					});
				}
			})
		]
	});
}
// factory/web/TracePanel.jsx
var tn = [
	{
		id: "all",
		label: "alle"
	},
	{
		id: "job",
		label: "jobs"
	},
	{
		id: "mission",
		label: "mission"
	},
	{
		id: "skill",
		label: "skills"
	},
	{
		id: "tool",
		label: "tools"
	},
	{
		id: "routing",
		label: "routing"
	},
	{
		id: "board",
		label: "forum"
	}
];
function nn(e) {
	return Re(e);
}
function rn({ store: e, stageBridge: t }) {
	let { events: n, filter: r, paused: i, connection: a, lastEventId: o, traceError: s } = x(e, e.selectors.trace), [c, l] = (0, _.useState)(!1), [u, d] = (0, _.useState)(0), [f, p] = (0, _.useState)(0), m = a?.state || "reconnecting", h = m !== "live", g = m === "offline" ? `Datenlücke: Verbindung getrennt (${a?.error || "Daemon nicht erreichbar"})` : m === "reconnecting" ? `Live-Strom wird verbunden — Replay läuft ab ID ${a?.lastEventId || o}` : `Datenstand veraltet — Fallback aktiv (${a?.error || "keine neuen Live-Ereignisse"})`, v = () => {
		let n = !i;
		e.setPaused(n), n ? t?.pauseScheduler?.() : t?.resumeScheduler?.();
	}, y = (0, _.useCallback)((e) => {
		l(e), e || d(0);
	}, []), b = (0, _.useCallback)((e) => {
		d((t) => t + e);
	}, []), S = () => {
		l(!1), d(0), p((e) => e + 1);
	}, C = (t) => {
		l(!1), d(0), p((e) => e + 1), e.loadTrace(t);
	};
	return /* @__PURE__ */ (0, P.jsxs)("section", {
		className: "panel trace",
		id: "p-trace",
		"data-scroll-locked": c ? "1" : "0",
		children: [
			/* @__PURE__ */ (0, P.jsxs)("div", {
				className: "phead",
				children: [
					/* @__PURE__ */ (0, P.jsx)("h2", { children: "Strom" }),
					/* @__PURE__ */ (0, P.jsx)("div", {
						className: "chips",
						id: "filters",
						children: tn.map((e) => /* @__PURE__ */ (0, P.jsx)("button", {
							className: "chip" + (r === e.id ? " on" : ""),
							"data-f": e.id,
							type: "button",
							onClick: () => C(e.id),
							children: e.label
						}, e.id))
					}),
					/* @__PURE__ */ (0, P.jsx)("button", {
						className: "ghost" + (i ? " on" : ""),
						id: "pause",
						type: "button",
						onClick: v,
						children: i ? "läuft weiter" : "pausieren"
					})
				]
			}),
			/* @__PURE__ */ (0, P.jsxs)("div", {
				className: "ev head",
				"aria-hidden": "true",
				children: [
					/* @__PURE__ */ (0, P.jsx)("span", {
						className: "t",
						children: "Zeit"
					}),
					/* @__PURE__ */ (0, P.jsx)("span", {
						className: "type",
						children: "Typ"
					}),
					/* @__PURE__ */ (0, P.jsx)("span", {
						className: "msg",
						children: "Detail"
					})
				]
			}),
			/* @__PURE__ */ (0, P.jsx)("div", {
				className: "trace-gap" + (m === "offline" ? " bad" : ""),
				id: "trace-gap",
				hidden: !h,
				children: h ? g : ""
			}),
			c ? /* @__PURE__ */ (0, P.jsxs)("div", {
				className: "trace-lock-bar",
				id: "trace-scroll-lock",
				role: "status",
				"aria-live": "polite",
				children: [/* @__PURE__ */ (0, P.jsxs)("span", {
					className: "trace-lock-label",
					children: [
						/* @__PURE__ */ (0, P.jsx)("i", {
							className: "trace-lock-dot",
							"aria-hidden": "true"
						}),
						"Scroll-Sperre aktiv",
						u > 0 ? ` · ${u} neu` : " · Leseposition fixiert"
					]
				}), /* @__PURE__ */ (0, P.jsx)("button", {
					type: "button",
					className: "ghost trace-lock-btn",
					id: "trace-jump-live",
					onClick: S,
					children: "Zum Neuesten ↑"
				})]
			}) : null,
			/* @__PURE__ */ (0, P.jsx)(Gt, {
				id: "events",
				className: "stream",
				ariaLive: "polite",
				items: n,
				itemHeight: 25,
				threshold: 40,
				preserveScrollOnPrepend: !0,
				resetKey: r,
				scrollToTopSeq: f,
				onScrollLockChange: y,
				onPrependedWhileLocked: b,
				getKey: (e, t) => e.id == null ? `ev-${e.t || ""}-${e.type || ""}-${t}` : `ev-${e.id}`,
				empty: s ? /* @__PURE__ */ (0, P.jsx)("div", {
					className: "row",
					children: /* @__PURE__ */ (0, P.jsx)("span", {
						className: "meta",
						children: s
					})
				}) : null,
				renderItem: (e) => /* @__PURE__ */ (0, P.jsxs)("div", {
					className: "ev" + (e._fresh ? " fresh" : ""),
					"data-kind": Ne(e.type),
					children: [
						/* @__PURE__ */ (0, P.jsx)("span", {
							className: "t",
							children: String(e.t || "").slice(11, 19)
						}),
						/* @__PURE__ */ (0, P.jsx)("span", {
							className: "type",
							children: e.type
						}),
						/* @__PURE__ */ (0, P.jsx)("span", {
							className: "msg",
							children: nn(e)
						})
					]
				})
			})
		]
	});
}
// factory/web/RoutesPanel.jsx
var an = [
	{
		key: "routeRegret",
		label: "Regret",
		hint: "1 − gewählter Score / bester Score"
	},
	{
		key: "contractRejectRate",
		label: "Contract-Rejects",
		hint: "Anteil Versuche ohne gültigen Contract (rejected / attempts)"
	},
	{
		key: "contextLossRate",
		label: "Kontextverlust",
		hint: "verworfene / alle Notizen im Digest"
	}
];
function on(e, t) {
	return !t || e == null ? "n/a" : (Number(e) * 100).toFixed(1) + " %";
}
function sn({ store: e }) {
	let { routing: t } = x(e, e.selectors.routes), n = t?.keys || [], r = t?.metrics || null;
	return /* @__PURE__ */ (0, P.jsxs)("section", {
		className: "panel routes",
		id: "p-routes",
		children: [
			/* @__PURE__ */ (0, P.jsxs)("div", {
				className: "phead",
				children: [/* @__PURE__ */ (0, P.jsx)("h2", { children: "Pfad-Weber & Siegel" }), /* @__PURE__ */ (0, P.jsxs)("span", {
					className: "hint",
					children: [t?.strategy || "verteilt", " · Atem / Grenze"]
				})]
			}),
			/* @__PURE__ */ (0, P.jsx)(vt, {
				store: e,
				compact: !0,
				onOpenFull: () => e.setStageView?.("router")
			}),
			/* @__PURE__ */ (0, P.jsx)("div", {
				id: "metrics",
				children: r ? an.map(({ key: e, label: t, hint: n }) => {
					let i = r[e] || {}, a = Number(i.samples || 0), o = i.level || "unknown";
					return /* @__PURE__ */ (0, P.jsxs)("div", {
						className: "row metric",
						title: n,
						children: [/* @__PURE__ */ (0, P.jsxs)("span", { children: [t, /* @__PURE__ */ (0, P.jsx)("span", {
							className: `lvl ${o}`,
							children: o
						})] }), /* @__PURE__ */ (0, P.jsxs)("span", {
							className: "id",
							children: [
								on(i.value, a),
								" · ",
								a ? `n ${a}` : "keine Spur"
							]
						})]
					}, e);
				}) : /* @__PURE__ */ (0, P.jsx)("div", {
					className: "row",
					children: /* @__PURE__ */ (0, P.jsx)("span", {
						className: "id",
						children: "Keine Siegelwerte geliefert"
					})
				})
			}),
			/* @__PURE__ */ (0, P.jsx)("div", {
				id: "keys",
				children: n.length ? n.map((e) => {
					let t = Math.max(0, Math.min(1, e.rpm / Math.max(1, e.learnedLimit))), n = `${e.rpm}/${e.learnedLimit} Atem · ${e.latency} ms · ok ${e.ok} · err ${e.err}${e.cooldownMs ? ` · Ruhezeit ${e.cooldownMs} ms` : ""}`;
					return /* @__PURE__ */ (0, P.jsxs)("div", {
						className: "row",
						title: n,
						children: [/* @__PURE__ */ (0, P.jsxs)("span", { children: [e.key, /* @__PURE__ */ (0, P.jsx)("span", {
							className: "meter",
							children: /* @__PURE__ */ (0, P.jsx)("i", {
								className: e.cooldownMs ? "cool" : t > .7 ? "warm" : "",
								style: { width: `${Math.round(t * 100)}%` }
							})
						})] }), /* @__PURE__ */ (0, P.jsxs)("span", {
							className: "id",
							children: [
								e.rpm,
								"/",
								e.learnedLimit,
								" · ",
								e.latency,
								" ms"
							]
						})]
					}, e.key);
				}) : /* @__PURE__ */ (0, P.jsx)("div", {
					className: "row",
					children: /* @__PURE__ */ (0, P.jsx)("span", {
						className: "id",
						children: "keine Siegel in der Rüstkammer — Gefährten können nicht ausrücken."
					})
				})
			})
		]
	});
}
// factory/web/DockComposer.jsx
function cn({ store: e, onDockMeasure: t }) {
	let { entryMode: n, roles: r, sessions: i, workspaces: a, selectedSessionId: o, selectedWorkspace: s, projectLabel: c } = x(e, e.selectors.composer), { activeRailTab: l, activeMonitorTab: u, stageView: d } = x(e, e.selectors.layout), f = (0, _.useRef)(null), [p, m] = (0, _.useState)(!1), [h, g] = (0, _.useState)(""), [v, y] = (0, _.useState)(""), [b, S] = (0, _.useState)("orchestrator"), [C, w] = (0, _.useState)(""), [T, E] = (0, _.useState)(""), D = n === "orchestrator", O = D && r.includes("orchestrator") ? ["orchestrator"] : r;
	(0, _.useEffect)(() => {
		O.includes(b) || (O.includes("orchestrator") ? S("orchestrator") : O.length && S(O[0]));
	}, [O, b]), (0, _.useEffect)(() => {
		if (t?.(f.current), typeof ResizeObserver == "function" && f.current) {
			let e = new ResizeObserver(() => t?.(f.current));
			return e.observe(f.current), () => e.disconnect();
		}
	}, [t, p]);
	let k = i.find((e) => e.id === o), A = a.filter((e) => e.available), ee = [...new Set(i.map((e) => String(e.project || "").trim()).filter(Boolean))];
	return /* @__PURE__ */ (0, P.jsxs)("div", {
		className: "dock",
		ref: f,
		children: [/* @__PURE__ */ (0, P.jsxs)("nav", {
			className: "tabs",
			"aria-label": "Bereiche",
			children: [
				/* @__PURE__ */ (0, P.jsx)("a", {
					href: "#p-net",
					onClick: () => e.setStageView?.("swarm"),
					children: "Schwarm"
				}),
				/* @__PURE__ */ (0, P.jsx)("a", {
					href: "#p-orch-chat",
					onClick: () => e.setRailTab("chat"),
					children: "Büro"
				}),
				/* @__PURE__ */ (0, P.jsx)("a", {
					href: "#p-ledger",
					onClick: () => e.setMonitorTab("ledger"),
					children: "Vorgänge"
				}),
				/* @__PURE__ */ (0, P.jsx)("a", {
					href: "#p-board",
					onClick: () => e.setRailTab("mission"),
					children: "Forum"
				}),
				/* @__PURE__ */ (0, P.jsx)("a", {
					href: "#p-trace",
					onClick: () => e.setMonitorTab("trace"),
					children: "Strom"
				}),
				/* @__PURE__ */ (0, P.jsx)("a", {
					href: "#p-routes",
					onClick: () => e.setMonitorTab("routes"),
					children: "Schlüssel"
				})
			]
		}), /* @__PURE__ */ (0, P.jsxs)("div", {
			className: "dock-bar",
			children: [/* @__PURE__ */ (0, P.jsxs)("nav", {
				className: "dock-nav",
				"aria-label": "Werkzeuge",
				children: [
					/* @__PURE__ */ (0, P.jsx)("button", {
						type: "button",
						className: "dock-nav-btn" + (d === "swarm" ? " on" : ""),
						onClick: () => {
							e.setStageView?.("swarm"), e.setState({ focusAgent: null }), document.getElementById("p-net")?.scrollIntoView({ block: "nearest" });
						},
						children: "Bühne"
					}),
					/* @__PURE__ */ (0, P.jsx)("button", {
						type: "button",
						className: "dock-nav-btn" + (l === "chat" ? " on" : ""),
						onClick: () => e.setRailTab("chat"),
						children: "Büro"
					}),
					/* @__PURE__ */ (0, P.jsx)("button", {
						type: "button",
						className: "dock-nav-btn" + (l === "mission" ? " on" : ""),
						onClick: () => e.setRailTab("mission"),
						children: "Forum"
					}),
					/* @__PURE__ */ (0, P.jsx)("button", {
						type: "button",
						className: "dock-nav-btn" + (l === "monitor" && u === "ledger" ? " on" : ""),
						onClick: () => e.setMonitorTab("ledger"),
						children: "Vorgänge"
					}),
					/* @__PURE__ */ (0, P.jsx)("button", {
						type: "button",
						className: "dock-nav-btn" + (l === "monitor" && u === "trace" ? " on" : ""),
						onClick: () => e.setMonitorTab("trace"),
						children: "Strom"
					}),
					/* @__PURE__ */ (0, P.jsx)("button", {
						type: "button",
						className: "dock-nav-btn" + (l === "monitor" && u === "routes" ? " on" : ""),
						onClick: () => e.setMonitorTab("routes"),
						children: "Schlüssel"
					}),
					/* @__PURE__ */ (0, P.jsx)("button", {
						type: "button",
						className: "dock-nav-btn" + (l === "monitor" && u === "sessions" ? " on" : ""),
						onClick: () => e.setMonitorTab("sessions"),
						children: "Sessions"
					})
				]
			}), /* @__PURE__ */ (0, P.jsxs)("div", {
				className: "composer" + (p ? " expanded" : ""),
				children: [/* @__PURE__ */ (0, P.jsxs)("form", {
					id: "jobform",
					className: p ? "expanded" : "",
					onSubmit: async (t) => {
						if (t.preventDefault(), !h.trim()) e.showToast("Auftrag fehlt"), document.getElementById("task")?.focus();
						else try {
							if (b === "orchestrator") {
								let t = [h, v ? `Kontext: ${v}` : ""].filter(Boolean).join("\n\n");
								(await e.sendOrchestratorChat(t))?.lane === "chat" && e.setRailTab?.("chat");
							} else await e.submitJob({
								role: b,
								task: h,
								context: v
							});
							g(""), y("");
						} catch (t) {
							e.showToast("Fehler: " + t.message);
						}
					},
					children: [/* @__PURE__ */ (0, P.jsxs)("div", {
						className: "crow",
						children: [
							/* @__PURE__ */ (0, P.jsx)("input", {
								id: "task",
								placeholder: "Schnellauftrag — / fokussiert",
								autoComplete: "off",
								required: !0,
								value: h,
								onChange: (e) => g(e.target.value)
							}),
							/* @__PURE__ */ (0, P.jsx)("button", {
								className: "primary",
								type: "submit",
								children: "Einreihen"
							}),
							/* @__PURE__ */ (0, P.jsx)("button", {
								className: "ghost more",
								type: "button",
								id: "composer-more",
								"aria-expanded": p ? "true" : "false",
								"aria-controls": "jobform",
								onClick: () => m((e) => !e),
								children: p ? "Weniger" : "Optionen"
							})
						]
					}), /* @__PURE__ */ (0, P.jsxs)("div", {
						className: "cadv",
						children: [
							/* @__PURE__ */ (0, P.jsx)("select", {
								id: "role",
								"aria-label": "Rolle",
								value: b,
								onChange: (e) => S(e.target.value),
								children: O.map((e) => /* @__PURE__ */ (0, P.jsx)("option", {
									value: e,
									children: e
								}, e))
							}),
							/* @__PURE__ */ (0, P.jsxs)("select", {
								id: "session",
								"aria-label": "Session",
								value: o,
								onChange: (t) => e.selectSession(t.target.value),
								children: [/* @__PURE__ */ (0, P.jsx)("option", {
									value: "",
									children: "ohne Session"
								}), i.map((e) => /* @__PURE__ */ (0, P.jsx)("option", {
									value: e.id,
									children: `${e.name}${e.project ? " · " + e.project : ""}${e.workspace ? " · " + e.workspace : ""} (${e.bytes}/${e.budgetBytes} B)${e.state === "active" ? "" : ` · Archiv (${e.daysLeft ?? 0} T)`}`
								}, e.id))]
							}),
							/* @__PURE__ */ (0, P.jsx)("select", {
								id: "workspace",
								"aria-label": "Workspace",
								disabled: !!k,
								value: k ? k.workspace || "" : s,
								onChange: (t) => e.setState({ selectedWorkspace: t.target.value }),
								title: k ? k.workspace ? `Session ist an Workspace ${k.workspace} gebunden.` : "Session hat keinen zusaetzlichen Workspace; Bindung bleibt /project." : A.length ? "Workspace fuer neue Sessions; read-only oder explizit schreibbar je Eintrag. Bestehende Sessions behalten ihre Bindung." : "Kein zusaetzlicher Workspace konfiguriert; neue Sessions laufen gegen /project.",
								children: a.length ? /* @__PURE__ */ (0, P.jsxs)(P.Fragment, { children: [/* @__PURE__ */ (0, P.jsx)("option", {
									value: "",
									children: "— Standard /project —"
								}), a.map((e) => /* @__PURE__ */ (0, P.jsx)("option", {
									value: e.id,
									disabled: !e.available,
									children: `${e.label}${e.readOnly ? " · read-only" : " · schreibbar"}${e.available ? "" : " · nicht verfügbar"}`
								}, e.id))] }) : /* @__PURE__ */ (0, P.jsx)("option", {
									value: "",
									disabled: !0,
									children: "kein zusätzlicher Workspace konfiguriert"
								})
							}),
							/* @__PURE__ */ (0, P.jsx)("input", {
								id: "project",
								list: "project-list",
								placeholder: "Projekt / Label",
								autoComplete: "off",
								title: "Projektlabel fuer die Session; der Workspace wird oben ausgewaehlt (ohne Auswahl /project).",
								value: c,
								onChange: (t) => e.setState({ projectLabel: t.target.value })
							}),
							/* @__PURE__ */ (0, P.jsx)("datalist", {
								id: "project-list",
								children: ee.map((e) => /* @__PURE__ */ (0, P.jsx)("option", { value: e }, e))
							}),
							/* @__PURE__ */ (0, P.jsx)("input", {
								id: "context",
								placeholder: "Kontextrahmen (optional)",
								autoComplete: "off",
								value: v,
								onChange: (e) => y(e.target.value)
							}),
							/* @__PURE__ */ (0, P.jsx)("button", {
								className: "ghost",
								type: "button",
								id: "new-session",
								onClick: () => {
									e.setMonitorTab("sessions"), requestAnimationFrame(() => {
										let e = document.getElementById("chat-name");
										e?.focus(), e?.scrollIntoView?.({ block: "nearest" });
									});
								},
								children: "Session"
							}),
							/* @__PURE__ */ (0, P.jsx)("button", {
								className: "ghost",
								type: "button",
								id: "close-session",
								onClick: async () => {
									if (!o) {
										e.showToast("Keine Session ausgewaehlt");
										return;
									}
									let t = Number(k?.retentionDays) || 30;
									if (globalThis.confirm?.(`Session archivieren? Sie bleibt ${t} Tage wiederherstellbar; die Notizen bleiben erhalten.`)) try {
										await e.closeActiveSession();
									} catch (t) {
										e.showToast("Fehler: " + t.message);
									}
								},
								children: "Archivieren"
							}),
							/* @__PURE__ */ (0, P.jsx)("button", {
								className: "ghost",
								type: "button",
								id: "swarm",
								onClick: async () => {
									try {
										await e.startSwarm({
											goal: h,
											role: b || (D ? "orchestrator" : "")
										}) && g("");
									} catch (t) {
										e.showToast("Fehler: " + t.message);
									}
								},
								children: "Schwarm"
							}),
							/* @__PURE__ */ (0, P.jsx)("button", {
								className: "ghost",
								type: "button",
								id: "hierarchy",
								title: "Projektauftrag an den persistenten Orchestrator",
								onClick: async () => {
									try {
										await e.startMission({ goal: h }) && g("");
									} catch (t) {
										e.showToast("Fehler: " + t.message);
									}
								},
								children: D ? "Orchestrator" : "Mission"
							})
						]
					})]
				}), /* @__PURE__ */ (0, P.jsxs)("form", {
					id: "boardform",
					onSubmit: async (t) => {
						t.preventDefault();
						try {
							await e.postBoard({
								body: C,
								mentions: T
							}), w(""), E("");
						} catch (t) {
							e.showToast("Fehler: " + t.message);
						}
					},
					children: [
						/* @__PURE__ */ (0, P.jsx)("input", {
							id: "body",
							placeholder: "Offener Punkt ins Forum",
							autoComplete: "off",
							required: !0,
							value: C,
							onChange: (e) => w(e.target.value)
						}),
						/* @__PURE__ */ (0, P.jsx)("input", {
							id: "mentions",
							placeholder: "pings: crosscheck, editor",
							autoComplete: "off",
							value: T,
							onChange: (e) => E(e.target.value)
						}),
						/* @__PURE__ */ (0, P.jsx)("button", {
							type: "submit",
							children: "Posten"
						})
					]
				})]
			})]
		})]
	});
}
Object.freeze([
	{
		id: "vector",
		area: "routing",
		owner: "model_scores.vector",
		unit: "rating",
		min: 0,
		max: 1,
		neutral: .5,
		consumer: "vectorScore()",
		meaning: "Gelernter Qualitaetsvektor je Aufgabe, Provider und Modell; 0.5 ist Unwissen, nicht Mittelmaß."
	},
	{
		id: "pool",
		area: "routing",
		owner: "provider_models.weight",
		unit: "preference",
		min: 0,
		max: 10,
		neutral: 1,
		consumer: "preferenceBonus()",
		meaning: "Nutzer-Praeferenz. 0 pausiert, 1 ist neutral, 10 ist maximal +0.27 auf einen Score von 0..~1.3."
	},
	{
		id: "note",
		area: "context",
		owner: "session_notes.weight",
		unit: "trust",
		min: 0,
		max: 1,
		neutral: .5,
		consumer: "noteScore()",
		meaning: "Persistente Notiz. Der Digest rankt nach Gewicht, Rezenz und Evidenz statt nur nach Status."
	},
	{
		id: "promptTier",
		area: "prompt",
		owner: "promptPlan()",
		unit: "share",
		min: 0,
		max: 1,
		neutral: 0,
		consumer: "promptPlan()",
		meaning: "Budgetanteil je Systemprompt-Ebene: P0 Mission/Contract, P1 Rolle, P2 Skills. Board und Session-Kontext laufen nicht ueber promptPlan, sondern ueber sessionDigest-Bytes."
	},
	{
		id: "typography",
		area: "ui",
		owner: "theme.css",
		unit: "step",
		min: 400,
		max: 600,
		neutral: 400,
		consumer: "--fw-1..3",
		meaning: "Schriftschnitt-Stufe. 400 traegt Daten, 500 traegt Labels, 600 traegt Titel; keine Ad-hoc-Werte."
	}
]);
function ln(e, t, n, r = t) {
	let i = Number(e);
	return Number.isFinite(i) ? Math.max(t, Math.min(n, i)) : r;
}
function un(e) {
	let t = ln(e, 0, 10, 1);
	return Number(((t - 1) * .03).toFixed(4));
}
function dn(e) {
	return String(Number.isInteger(e) ? e : Number(e.toFixed(2)));
}
function fn(e) {
	let t = ln(e, 0, 10, 1), n = un(t);
	if (t <= 0) return {
		weight: t,
		bonus: n,
		label: "aus",
		neutral: !1,
		off: !0
	};
	let r = n > 0 ? `+${n.toFixed(2)}` : n < 0 ? `−${Math.abs(n).toFixed(2)}` : "neutral";
	return {
		weight: t,
		bonus: n,
		label: `${dn(t)} · ${r}`,
		neutral: n === 0,
		off: !1
	};
}
Object.freeze({
	outcome: .75,
	recency: .15,
	evidence: .1
}), Object.freeze([
	{
		id: "P0",
		share: .35,
		meaning: "Mission, Scope, Abnahme, Contract"
	},
	{
		id: "P1",
		share: .35,
		meaning: "Rollenauftrag"
	},
	{
		id: "P2",
		share: .3,
		meaning: "Skills"
	}
]), Object.freeze({
	contractRejectRate: {
		warn: .05,
		escalate: .15,
		fail: .3,
		consumer: "report-weights + job-ledger (contractValidity)",
		meaning: "Anteil Versuche ohne gueltigen Contract (rejected / attempts)"
	},
	routeRegret: {
		warn: .05,
		escalate: .15,
		fail: .3,
		consumer: "report-weights",
		meaning: "1 - gewaehlter Score / bester Score"
	},
	contextLossRate: {
		warn: .2,
		escalate: .4,
		fail: .6,
		consumer: "report-weights (session.digest)",
		meaning: "Verworfene Notizen / alle Notizen im Digest"
	},
	noteDropHigh: {
		warn: 1,
		escalate: 3,
		fail: 10,
		consumer: "report-weights",
		meaning: "Verworfene Notizen mit Gewicht >= 0.8"
	},
	errorPressure: {
		warn: .35,
		escalate: .6,
		fail: .8,
		consumer: null,
		meaning: "Fehlversuche / Versuche eines Modells"
	},
	contractRetries: {
		warn: 1,
		escalate: 2,
		fail: 3,
		consumer: null,
		meaning: "Format-Korrekturversuche pro Job"
	},
	promptBudgetUse: {
		warn: .8,
		escalate: .95,
		fail: 1.01,
		consumer: "report-weights",
		meaning: "Benutzte Tokens / Budget"
	}
});
// factory/ui/github.js
var pn = { "Content-Type": "application/json" };
function mn() {
	return "<h2>GitHub</h2><div class=\"cfgbox\" data-section=\"github\"><div class=\"cfgrow\"><span class=\"meta\" id=\"gh-status\">Status wird geladen …</span></div><div class=\"cfgrow\"><button class=\"primary\" id=\"gh-connect\">GitHub verbinden</button><button id=\"gh-refresh\">aktualisieren</button><button class=\"ghost\" id=\"gh-logout\">trennen</button></div><p class=\"meta\">OAuth über diese Daemon-Instanz. Klone und Worktrees liegen unter dem Datenverzeichnis, nie im Projekt.</p><div id=\"gh-repos\"></div><div id=\"gh-available\"></div></div>";
}
function hn(e) {
	return "<div class=\"hist-row gh-repo\" data-id=\"" + C(e.id) + "\"><b>" + C(e.fullName) + "</b><span class=\"meta\">" + C(e.defaultBranch) + " · verbunden</span><div class=\"cfgrow\"><input class=\"gh-branch\" placeholder=\"Branch für Worktree\" autocomplete=\"off\"><button class=\"gh-add\">Worktree</button><button class=\"gh-list\">anzeigen</button></div><div class=\"meta gh-wt\"></div></div>";
}
function gn(e) {
	let t = e.primary ? " (Haupt-Klon)" : e.managed ? "" : " (extern)";
	return "<div class=\"gh-wt-row\">" + C(e.branch || (e.detached ? "detached" : "?")) + t + " · " + C(e.path) + (e.managed && !e.primary ? " <button class=\"ghost gh-remove\" data-path=\"" + C(e.path) + "\">entfernen</button>" : "") + "</div>";
}
function _n(e, t) {
	e && (e.innerHTML = (t || []).map(gn).join("") || "<span class=\"meta\">Keine Worktrees.</span>");
}
function vn(e) {
	let t = S("gh-status");
	t && (t.textContent = e.configured ? e.connected ? "verbunden als " + e.login : "nicht verbunden" : "OAuth nicht konfiguriert: GITHUB_CLIENT_ID und GITHUB_CLIENT_SECRET fehlen", S("gh-connect").disabled = e.connected || !e.configured, S("gh-logout").disabled = !e.connected, S("gh-refresh").disabled = !e.configured && !e.connected, S("gh-repos").innerHTML = (e.repos || []).map(hn).join("") || "<p class=\"meta\">Kein Repository verbunden.</p>");
}
async function yn() {
	try {
		vn(await j("/api/github/status"));
	} catch (e) {
		M(e, "GitHub-Status");
	}
}
async function bn() {
	let e = S("gh-available");
	if (e) {
		e.innerHTML = "<p class=\"meta\">Repositories werden geladen …</p>";
		try {
			let t = await j("/api/github/repos");
			e.innerHTML = (t.repos || []).map((e) => "<div class=\"hist-row\"><b>" + C(e.fullName) + "</b><span class=\"meta\">" + (e.private ? "privat" : "oeffentlich") + " · " + C(e.defaultBranch) + "</span>" + (e.connected ? "<span class=\"meta\">verbunden</span>" : "<button class=\"gh-connect-repo\" data-name=\"" + C(e.fullName) + "\">verbinden</button>") + "</div>").join("") || "<p class=\"meta\">Keine Repositories sichtbar.</p>", t.truncated && (e.innerHTML += "<p class=\"meta\">Liste bei 500 Repositories gekappt.</p>");
		} catch (t) {
			e.innerHTML = "", M(t, "Repository-Liste");
		}
	}
}
async function xn() {
	let e = S("gh-repos"), t = S("gh-available");
	e && t && (S("gh-connect").addEventListener("click", async () => {
		let e = window.open("", "_blank", "width=520,height=720");
		try {
			let t = await j("/api/github/oauth/start", {
				method: "POST",
				headers: pn,
				body: "{}"
			});
			e && (e.location = t.url), O("GitHub-Fenster geoeffnet; danach „aktualisieren“ druecken");
		} catch (t) {
			e && e.close(), M(t, "GitHub verbinden");
		}
	}), S("gh-refresh").addEventListener("click", async () => {
		await yn(), await bn();
	}), S("gh-logout").addEventListener("click", async () => {
		try {
			await j("/api/github/logout", {
				method: "POST",
				headers: pn,
				body: "{}"
			}), S("gh-available").innerHTML = "", await yn(), O("GitHub getrennt");
		} catch (e) {
			M(e, "GitHub trennen");
		}
	}), e.addEventListener("click", async (e) => {
		let t = e.target.closest(".gh-repo");
		if (!t) return;
		let n = t.dataset.id;
		try {
			if (e.target.closest(".gh-add")) {
				let e = t.querySelector(".gh-branch")?.value.trim() || "", r = await j("/api/github/repos/" + encodeURIComponent(n) + "/worktrees", {
					method: "POST",
					headers: pn,
					body: JSON.stringify({ branch: e })
				});
				_n(t.querySelector(".gh-wt"), r.worktrees), O("Worktree: " + r.worktree.branch);
			} else if (e.target.closest(".gh-list")) {
				let e = await j("/api/github/repos/" + encodeURIComponent(n) + "/worktrees");
				_n(t.querySelector(".gh-wt"), e.worktrees);
			} else if (e.target.closest(".gh-remove")) {
				let r = e.target.closest(".gh-remove").dataset.path;
				await j("/api/github/repos/" + encodeURIComponent(n) + "/worktrees?path=" + encodeURIComponent(r), { method: "DELETE" });
				let i = await j("/api/github/repos/" + encodeURIComponent(n) + "/worktrees");
				_n(t.querySelector(".gh-wt"), i.worktrees), O("Worktree entfernt");
			}
		} catch (e) {
			M(e, "Worktree");
		}
	}), t.addEventListener("click", async (e) => {
		let t = e.target.closest(".gh-connect-repo");
		if (t) try {
			await j("/api/github/repos/connect", {
				method: "POST",
				headers: pn,
				body: JSON.stringify({ fullName: t.dataset.name })
			}), await yn(), await bn(), O("Repository verbunden: " + t.dataset.name);
		} catch (e) {
			M(e, "Repository verbinden");
		}
	}), await yn());
}
// factory/ui/config.js
var Sn = "";
function Cn(e) {
	let t = Number(e);
	return Number.isFinite(t) ? t === 0 ? "$0" : "$" + (t < .01 ? t.toFixed(4) : t.toFixed(2)) : "?";
}
function wn(e) {
	return e.free ? "free" : e.priceIn === null || e.priceIn === void 0 || e.priceOut === null || e.priceOut === void 0 ? "Preis n/a" : Cn(e.priceIn) + " / " + Cn(e.priceOut) + " · 1M";
}
function Tn(e) {
	let t = Number(e.weight);
	return Number.isFinite(t) ? t : 1;
}
async function En(e) {
	try {
		let t = await j("/api/config"), n = t.providers || [], r = n.find((n) => n.id === (e || t.provider?.id)) || n[0] || {}, i = r.models || [], a = (t.provider?.id === r.id ? t.model : r.defaultModel) || i[0]?.id || "", o = i.find((e) => e.id === a)?.contextWindow, s = r.id === t.provider?.id && t.provider?.baseUrl || r.baseUrl, c = [...new Set(r.keyEnv || [])], l = (r.keyEnv || []).find((e) => t.keys.some((t) => t.name === e && t.set)) || "", u = c.includes(Sn) ? Sn : l, d = "<option value=\"\"" + (u ? "" : " selected") + ">ohne Key (lokal)</option>" + c.map((e) => {
			let n = t.keys.find((t) => t.name === e) || {
				name: e,
				set: !1,
				count: 0
			};
			return "<option value=\"" + C(e) + "\"" + (e === u ? " selected" : "") + ">" + C(e) + " · " + (n.set ? C(n.source || "gesetzt") : "leer") + "</option>";
		}).join(""), f = (e, t) => {
			let n = Tn(e), r = e.stale === !0, i = r || n <= 0, a = fn(n), o = t ? r ? "stale" : a.off ? "aus" : a.label : "—", s = e.contextWindow ? e.contextWindow + " ctx" : "ctx n/a";
			return "<div class=\"pool-row" + (t && i ? " is-off" : "") + "\" data-id=\"" + C(e.id) + "\" data-pool=\"" + (t ? "1" : "0") + "\"><span class=\"pool-main\"><b class=\"pool-id\" title=\"" + C(e.id) + "\">" + C(e.id) + "</b><span class=\"pool-meta\">" + C(wn(e)) + " · " + C(s) + "</span></span><span class=\"pool-state" + (r ? " is-stale" : i ? " is-off" : "") + "\"" + (r ? " title=\"vom Provider nicht mehr gemeldet; + Pool mit Gewicht reaktiviert\"" : "") + ">" + C(o) + "</span><span class=\"pool-act\">" + (t ? "<input class=\"pool-weight\" data-model=\"" + C(e.id) + "\" type=\"number\" min=\"0\" max=\"10\" step=\"0.5\" value=\"" + C(String(n)) + "\" aria-label=\"Gewicht " + C(e.id) + "\"><button class=\"ghost pool-remove\" data-model=\"" + C(e.id) + "\" title=\"aus dem Pool nehmen\">×</button>" : "<button class=\"ghost pool-add\" data-model=\"" + C(e.id) + "\" title=\"in den Pool aufnehmen\">+ Pool</button>") + "</span></div>";
		}, p = (e, t, n) => n.length ? "<div class=\"cfg-pool-group\" data-section=\"" + e + "\" data-group=\"" + C(t) + "\"><div class=\"pool-group-label\">" + C(t) + " · " + n.length + "</div>" + n.map((t) => f(t, e === "pool")).join("") + "</div>" : "", m = (e, t, n) => {
			let r = n.filter((e) => e.free), i = n.filter((e) => !e.free);
			return "<section class=\"pool-section\" data-section=\"" + e + "\"><h3 class=\"pool-title\">" + C(t) + " <span>" + n.length + "</span></h3>" + (n.length ? p(e, "free", r) + p(e, "bezahlt / Preis unbekannt", i) : "<div class=\"meta\">nichts</div>") + "</section>";
		}, h = {
			models: i,
			filter: ""
		}, g = (e) => ((e.providers || []).find((e) => e.id === r.id) || {}).models || [], _ = (e) => {
			let t = h.filter.trim().toLowerCase();
			return !t || e.id.toLowerCase().includes(t) || wn(e).toLowerCase().includes(t) || e.free && "free".includes(t);
		}, v = (e, t) => j(e, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				provider: r.id,
				...t
			})
		}), y = async (e, t) => {
			try {
				let n = await v("/api/config/models", e);
				return h.models = g(n), w(), O(t), !0;
			} catch (e) {
				return M(e, "Modell"), !1;
			}
		};
		function b() {
			document.querySelectorAll(".pool-weight").forEach((e) => {
				e.addEventListener("change", async () => {
					let t = e.getAttribute("data-model"), n = e.value.trim(), r = /^\d+(\.\d+)?$/.test(n) ? Number(n) : NaN;
					!Number.isFinite(r) || r < 0 || r > 10 ? (e.value = String(Tn(h.models.find((e) => e.id === t))), O("Gewicht unverändert (0–10): " + t)) : await y({
						model: t,
						weight: r
					}, "Gewicht gespeichert: " + t) || (e.value = String(Tn(h.models.find((e) => e.id === t))));
				});
			}), document.querySelectorAll(".pool-add").forEach((e) => {
				e.addEventListener("click", async () => {
					let t = e.getAttribute("data-model");
					await y({
						model: t,
						pool: !0
					}, "im Pool: " + t);
				});
			}), document.querySelectorAll(".pool-remove").forEach((e) => {
				e.addEventListener("click", async () => {
					let t = e.getAttribute("data-model");
					try {
						let e = await v("/api/config/models/remove", { model: t });
						h.models = g(e), w(), O("aus dem Pool: " + t);
					} catch (e) {
						M(e, "Entfernen");
					}
				});
			});
		}
		function x() {
			let e = S("cfg-model-list");
			e && (e.innerHTML = h.models.map((e) => {
				let t = [wn(e), e.contextWindow ? e.contextWindow + " ctx" : ""].filter(Boolean).join(" · ");
				return "<option value=\"" + C(e.id) + "\">" + C(t) + "</option>";
			}).join(""));
		}
		function w() {
			let e = h.models.filter((e) => e.pool === !0), t = h.models.filter((e) => e.pool !== !0);
			S("cfg-pool-list").innerHTML = m("pool", "im Pool", e.filter(_)) + m("available", "verfügbar", t.filter(_));
			let n = h.models.filter((e) => e.free).length;
			S("cfg-pool-count").textContent = e.length + " im Pool · " + t.length + " verfügbar · " + n + " free", x(), b();
		}
		S("drawer-title").textContent = "Konfiguration", S("drawer-body").innerHTML = "<div class=\"kv\"><span>Provider</span><span>" + C(r.name || "—") + (r.free ? " · free" : "") + "</span><span>Modell</span><span>" + C(a) + "</span><span>Endpunkt</span><span>" + C(t.baseUrlHost) + "</span><span>Keys aktiv</span><span>" + C(String(t.effective)) + "</span><span>Overlay</span><span>" + C(t.envFile) + "</span></div><h2>Provider</h2><div class=\"cfgbox\"><select id=\"cfg-provider\" aria-label=\"Provider\">" + n.map((e) => "<option value=\"" + C(e.id) + "\"" + (e.id === r.id ? " selected" : "") + (e.retired ? " disabled" : "") + ">" + C(e.name) + (e.retired ? " · retired" : e.auth === "none" ? " · lokal" : e.available ? " · Key" : " · kein Key") + "</option>").join("") + "</select><input id=\"cfg-model\" list=\"cfg-model-list\" value=\"" + C(a) + "\" placeholder=\"Modell-ID\"><datalist id=\"cfg-model-list\"></datalist><input id=\"cfg-base\" value=\"" + C(s || "") + "\" placeholder=\"Base-URL (nur custom)\"" + (r.id === "custom" ? "" : " readonly") + "><div class=\"cfgrow\"><button class=\"primary\" id=\"cfg-provider-save\"" + (r.retired ? " disabled" : "") + ">aktivieren</button></div><div class=\"meta\">" + (r.retired ? "retired, nicht aktivierbar" : r.auth === "none" ? "lokal, kein Key nötig · Erreichbarkeit ungeprüft" : r.available ? "Key vorhanden" : "kein Key hinterlegt") + " · " + (r.free ? "free tier" : "kostenpflichtig") + " · " + C(String(o ?? r.contextWindow ?? "?")) + " ctx" + (r.source ? " · Quelle " + C(r.source) : "") + "</div><div class=\"meta\">" + C(r.notes || "") + "</div>" + (t.modelValid === !1 && r.id === t.provider?.id ? "<div class=\"meta\">Modell nicht im Pool; aktiv ist " + C(t.model) + "</div>" : "") + "</div><h2>Modell-Pool</h2><div class=\"cfgbox\"><div class=\"cfgrow\"><button class=\"primary\" id=\"cfg-models-fetch\"" + (r.retired ? " disabled" : "") + ">Modelle laden (live)</button><span class=\"meta\" id=\"cfg-pool-count\">" + C(String(i.length)) + " im Katalog</span></div><p class=\"meta\">Fetch fragt die echte <code>/models</code>-API ab und füllt nur „verfügbar“. In den Pool kommt ein Modell erst über <b>+ Pool</b>. Gewicht 0 pausiert, 1 ist neutral, 10 ist maximal <b>+0.27</b> Score — kein Faktor 10. Geroutet wird nur, was im Pool liegt und Gewicht &gt; 0 hat. Preise erscheinen, wenn der Provider sie liefert; free ist eine eigene Kategorie.</p><p class=\"meta\">Router: " + C(t.routeStrategy || "spread") + " · das Modell oben ist Präferenz; ein Job-Modell pinnt weiterhin</p><div class=\"cfg-add\"><div class=\"pool-group-label\">Modell manuell hinzufügen</div><input id=\"cfg-new-model\" placeholder=\"Modell-ID (vendor/model oder model:free)\" autocomplete=\"off\"><input id=\"cfg-new-ctx\" type=\"number\" min=\"1\" placeholder=\"Kontextfenster (optional)\"><label class=\"meta\"><input id=\"cfg-new-free\" type=\"checkbox\"> free</label><div class=\"cfgrow\"><button class=\"ghost\" id=\"cfg-model-add\">hinzufügen</button></div></div><input id=\"cfg-model-filter\" placeholder=\"Pool filtern (ID, Preis, free)\" autocomplete=\"off\"><div id=\"cfg-pool-list\" class=\"pool-list\"></div></div>" + mn() + "<h2>Schlüssel</h2><div class=\"hist\">" + t.keys.map((e) => "<div class=\"hist-row\"><b>" + C(e.name) + "</b><span>" + (e.set ? "gesetzt" : e.blocked ? "blockiert" : "leer") + "</span><span>" + C(e.source || "—") + "</span><span>" + C(String(e.count)) + "</span></div>").join("") + "</div><h2>Setzen</h2><div class=\"cfgbox\"><select id=\"cfg-name\" aria-label=\"Schlüsselname\">" + d + "</select><div id=\"cfg-key-list\" class=\"key-list\"></div><input id=\"cfg-value\" type=\"password\" autocomplete=\"off\" placeholder=\"Ein Key pro Feld\"><div class=\"cfgrow\"><button class=\"primary\" id=\"cfg-add\">+ ADD</button><button class=\"ghost\" id=\"cfg-test\">testen</button><button class=\"ghost\" id=\"cfg-del\">Slot leeren</button></div><div class=\"meta\" id=\"cfg-key-hint\"></div><pre id=\"cfg-out\" class=\"meta\"></pre></div><div class=\"meta\" style=\"margin-top:10px\">Chips zeigen die Overlay-Liste, nicht fremde Prozess-/Projektwerte. Test ist ein echter Aufruf: Modelle + 1 Completion-Token, Prompt zaehlt mit; bei Listen der erste Key. Das Feld wird direkt geprueft und nicht gespeichert. Werte werden nie angezeigt.</div>", S("drawer").classList.add("open"), S("drawer").setAttribute("aria-hidden", "false"), w();
		let T = S("cfg-out");
		S("cfg-provider").addEventListener("change", () => En(S("cfg-provider").value)), S("cfg-provider-save").addEventListener("click", async () => {
			let e = S("cfg-provider").value, t = S("cfg-model").value.trim(), n = S("cfg-base").value.trim();
			try {
				let r = await j("/api/config/provider", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({
						provider: e,
						model: t,
						baseUrl: e === "custom" ? n : ""
					})
				});
				O(r.blocked ? "Overlay geschrieben, aber Prozesswert aktiv: " + r.active : r.routable === !1 ? "Provider aktiv, Modell aber pausiert (Gewicht 0): " + r.active : "Provider aktiv: " + r.active), En(e);
			} catch (e) {
				M(e, "Provider");
			}
		}), S("cfg-models-fetch").addEventListener("click", async () => {
			let e = S("cfg-models-fetch");
			e.disabled = !0, e.textContent = "lade /models …";
			try {
				let e = await v("/api/config/models/fetch");
				h.models = g(e), w();
				let t = e.fetched, n = t.stale ? ", " + t.stale + " stale" : "";
				O("Live: " + t.total + " gemeldet (" + t.added + " neu, " + t.updated + " aktualisiert" + n + ") · " + t.pool + " im Pool");
			} catch (e) {
				M(e, "Fetch");
			} finally {
				e.disabled = !1, e.textContent = "Modelle laden (live)";
			}
		}), S("cfg-model-add").addEventListener("click", async () => {
			let e = S("cfg-new-model").value.trim();
			if (!e) {
				O("Modell-ID fehlt");
				return;
			}
			let t = Number(S("cfg-new-ctx").value);
			await y({
				model: e,
				pool: !0,
				...Number.isFinite(t) && t > 0 ? { contextWindow: t } : {},
				free: S("cfg-new-free").checked
			}, "im Pool: " + e) && (S("cfg-new-model").value = "");
		}), S("cfg-model-filter").addEventListener("input", () => {
			h.filter = S("cfg-model-filter").value, w();
		});
		let E = () => {
			let e = S("cfg-name").value;
			Sn = e;
			let n = (t.keys || []).find((t) => t.name === e) || {}, i = Number(n.overlayCount || 0), a = Math.min(10, Number(r.total || 0)), o = S("cfg-key-list"), s = [];
			for (let e = 0; e < i; e += 1) s.push("<span class=\"key-chip\">Key " + (e + 1) + "<button type=\"button\" data-key-remove=\"" + e + "\" title=\"Key " + (e + 1) + " aus dem Overlay entfernen\">×</button></span>");
			i || s.push("<span class=\"key-chip empty\">keine Overlay-Keys</span>"), o.innerHTML = s.join(""), o.querySelectorAll("[data-key-remove]").forEach((t) => {
				t.addEventListener("click", async () => {
					let n = Number(t.getAttribute("data-key-remove"));
					if (e) try {
						await j("/api/config/key/remove", {
							method: "POST",
							headers: { "Content-Type": "application/json" },
							body: JSON.stringify({
								name: e,
								index: n
							})
						}), Sn = e, O("Key " + (n + 1) + " aus dem Overlay entfernt: " + e), En(r.id);
					} catch (e) {
						M(e, "Key entfernen");
					}
				});
			}), S("cfg-key-hint").textContent = a >= 10 ? "Maximal 10 Keys pro Provider (" + i + " in diesem Slot). Entferne zuerst einen Key." : i + " Overlay-Key(s) in diesem Slot · " + a + " / 10 pro Provider · ein Key pro Feld, keine Kommas.", S("cfg-add").disabled = a >= 10;
		};
		E(), S("cfg-name").addEventListener("change", E), S("cfg-add").addEventListener("click", async () => {
			let e = S("cfg-name").value;
			if (!e) {
				O("Kein Key-Name ausgewählt");
				return;
			}
			let t = S("cfg-value").value.trim();
			if (!t) O("Wert fehlt");
			else try {
				await j("/api/config/key/add", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({
						name: e,
						value: t
					})
				}), S("cfg-value").value = "", Sn = e, O("hinzugefuegt: " + e), En(r.id);
			} catch (e) {
				M(e, "Key hinzufuegen");
			}
		}), S("cfg-test").addEventListener("click", async () => {
			let e = S("cfg-name").value;
			T.textContent = "teste " + e + " …";
			try {
				let t = S("cfg-value").value.trim(), n = {
					name: e,
					provider: r.id,
					model: S("cfg-model").value.trim()
				};
				t && (n.value = t);
				let i = await j("/api/config/test", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify(n)
				});
				T.textContent = "Verdikt: " + i.verdict + (i.source ? " (" + i.source + ")" : "") + "\n" + i.checks.map((e) => e.check + "  " + (e.status || "—") + "  " + e.ms + "ms  " + (e.ok ? "ok" : "FEHLER") + "  " + (e.detail || "")).join("\n");
			} catch (e) {
				T.textContent = "Test: " + e.message;
			}
		}), S("cfg-del").addEventListener("click", async () => {
			let e = S("cfg-name").value;
			if (!e) O("Kein Key-Name ausgewählt");
			else try {
				await j("/api/config/key/" + encodeURIComponent(e), { method: "DELETE" }), O("entfernt: " + e), En();
			} catch (e) {
				M(e, "Entfernen");
			}
		}), xn();
	} catch (e) {
		M(e, "Konfiguration nicht lesbar");
	}
}
// factory/web/GithubPanel.jsx
function Dn({ store: e }) {
	let t = (0, _.useRef)(null);
	return (0, _.useEffect)(() => {
		let n = t.current;
		if (n) return n.innerHTML = mn(), xn().catch((t) => {
			e.showToast?.("GitHub nicht lesbar: " + (t?.message || t));
		}), () => {
			n.innerHTML = "";
		};
	}, [e]), /* @__PURE__ */ (0, P.jsx)("div", {
		className: "l4-github",
		ref: t
	});
}
// factory/web/DrawerHost.jsx
function On({ spec: e, craftedBy: t }) {
	let n = nt(e), r = rt(n.auraShape, 12, 12, 8.5);
	return /* @__PURE__ */ (0, P.jsxs)("div", {
		className: `skill-fx-preview preset-${n.preset}`,
		style: {
			"--fx-c1": n.primaryColor,
			"--fx-c2": n.secondaryColor,
			"--fx-dur": `${n.durationMs}ms`
		},
		children: [
			/* @__PURE__ */ (0, P.jsxs)("svg", {
				width: "16",
				height: "16",
				viewBox: "0 0 24 24",
				"aria-hidden": "true",
				style: { flex: "none" },
				children: [r ? /* @__PURE__ */ (0, P.jsx)("path", {
					d: r,
					fill: "none",
					stroke: n.primaryColor,
					strokeWidth: "2"
				}) : /* @__PURE__ */ (0, P.jsx)("circle", {
					cx: "12",
					cy: "12",
					r: "8",
					fill: "none",
					stroke: n.primaryColor,
					strokeWidth: "2"
				}), /* @__PURE__ */ (0, P.jsx)("circle", {
					cx: "12",
					cy: "12",
					r: "3",
					fill: n.secondaryColor
				})]
			}),
			/* @__PURE__ */ (0, P.jsxs)("span", { children: [
				n.label,
				" (",
				n.preset,
				")"
			] }),
			t === "outjob_model" ? /* @__PURE__ */ (0, P.jsx)("span", {
				className: "skill-outjob-tag",
				children: "Outjob"
			}) : null
		]
	});
}
function kn({ role: e, owner: t, state: n }) {
	return /* @__PURE__ */ (0, P.jsxs)("div", {
		className: "dossier",
		children: [/* @__PURE__ */ (0, P.jsx)(Rt, {
			role: e,
			size: 46
		}), /* @__PURE__ */ (0, P.jsxs)("div", { children: [/* @__PURE__ */ (0, P.jsx)("span", {
			className: "dossier-name",
			children: se(e)
		}), /* @__PURE__ */ (0, P.jsxs)("span", {
			className: "dossier-role",
			children: [
				e,
				t ? ` · ${t}` : "",
				n ? ` · ${n}` : ""
			]
		})] })]
	});
}
function An({ job: e, store: t }) {
	let [n, r] = (0, _.useState)(!1), i = String(e.jobKind || "work") === "skill_outjob", a = Array.isArray(e.activatedSkills) ? e.activatedSkills : [], o = !i && e.state === "complete" && Number(e.exit || 0) === 0 && !!t?.triggerSkillOutjob, s = async () => {
		if (t?.triggerSkillOutjob && !n) {
			r(!0);
			try {
				await t.triggerSkillOutjob(e.id, { force: !0 });
			} catch (e) {
				t.showToast?.("Fehler: " + e.message);
			} finally {
				r(!1);
			}
		}
	}, c = [
		["Status", `${e.status || e.state}${e.exit === void 0 ? "" : ` · exit ${e.exit}`}`],
		...i ? [["Typ", `Skill-Schmiede Outjob${e.sourceJobId ? ` · Quelle ${String(e.sourceJobId).slice(-8)}` : ""}`]] : [],
		["Modell", e.model || "—"],
		["Erstellt", ue(e.createdAt)],
		["Beendet", ue(e.finishedAt)],
		...e.error ? [["Fehler", e.error]] : [],
		["Contract", e.contractError ? `ungültig: ${e.contractError}` : e.contract ? "ok" : "—"],
		["Agent", e.agentId || "—"],
		["Session", e.sessionId || "—"],
		["Workspace", e.workspace || "— (Standard /project)"],
		["Key", e.key || "—"],
		["Kontext", `${e.contextBytes || 0} B von ${e.contextWindow || 0} tok`],
		["Thread", e.threadId || "—"]
	];
	return /* @__PURE__ */ (0, P.jsxs)(P.Fragment, { children: [
		/* @__PURE__ */ (0, P.jsx)(kn, {
			role: e.role,
			owner: "",
			state: String(e.status || e.state)
		}),
		/* @__PURE__ */ (0, P.jsx)("div", {
			className: "kv",
			children: c.map(([e, t]) => /* @__PURE__ */ (0, P.jsxs)(_.Fragment, { children: [/* @__PURE__ */ (0, P.jsx)("span", { children: e }), /* @__PURE__ */ (0, P.jsx)("span", {
				className: e === "Fehler" ? "bad" : void 0,
				children: t
			})] }, e))
		}),
		a.length ? /* @__PURE__ */ (0, P.jsxs)(P.Fragment, { children: [/* @__PURE__ */ (0, P.jsx)("h2", { children: "⚡ Fähigkeit aktiviert (Skill-Injekt)" }), /* @__PURE__ */ (0, P.jsx)("div", {
			className: "job-activated-list",
			children: a.map((e, t) => {
				let n = nt(e.animationSpec);
				return /* @__PURE__ */ (0, P.jsxs)("div", {
					className: "job-activated-card",
					style: {
						"--fx-c1": n.primaryColor,
						"--fx-c2": n.secondaryColor,
						"--fx-dur": `${n.durationMs}ms`
					},
					children: [
						/* @__PURE__ */ (0, P.jsxs)("div", {
							className: "job-activated-head",
							children: [/* @__PURE__ */ (0, P.jsxs)("b", { children: [
								"⚡ Fähigkeit aktiviert: ",
								e.skillName,
								" (Lv.",
								e.level || 1,
								")"
							] }), e.matchReason ? /* @__PURE__ */ (0, P.jsx)("span", {
								className: "job-activated-pill",
								children: e.matchReason
							}) : null]
						}),
						/* @__PURE__ */ (0, P.jsx)(On, {
							spec: n,
							craftedBy: e.isSecretPower ? "secret" : ""
						}),
						e.directive ? /* @__PURE__ */ (0, P.jsx)("div", {
							className: "skill-card-directive",
							children: e.directive
						}) : null
					]
				}, e.skillKey || e.skillName || t);
			})
		})] }) : null,
		o ? /* @__PURE__ */ (0, P.jsx)("div", {
			style: { margin: "6px 0 12px" },
			children: /* @__PURE__ */ (0, P.jsx)("button", {
				type: "button",
				className: "ghost",
				disabled: n,
				onClick: s,
				children: n ? "⚒ Skill-Outjob wird gestartet…" : "⚒ Skill-Outjob jetzt ausführen"
			})
		}) : null,
		/* @__PURE__ */ (0, P.jsx)("h2", { children: "Auftrag" }),
		/* @__PURE__ */ (0, P.jsx)("pre", { children: e.task || "" }),
		e.context ? /* @__PURE__ */ (0, P.jsxs)(P.Fragment, { children: [/* @__PURE__ */ (0, P.jsx)("h2", { children: "Kontext" }), /* @__PURE__ */ (0, P.jsx)("pre", { children: String(e.context).slice(0, 4e3) })] }) : null,
		/* @__PURE__ */ (0, P.jsx)("h2", { children: "Contract" }),
		/* @__PURE__ */ (0, P.jsx)("pre", { children: JSON.stringify(e.contract, null, 2) || "null" }),
		/* @__PURE__ */ (0, P.jsx)("h2", { children: "Ergebnis" }),
		/* @__PURE__ */ (0, P.jsx)("pre", { children: e.resultPreview || "(kein Ergebnis)" })
	] });
}
function jn({ agent: e, skillPool: t, store: n }) {
	let [r, i] = (0, _.useState)(""), [a, o] = (0, _.useState)(!1);
	if (!t) return null;
	let s = Math.max(4, Math.min(6, Number(t.capacity || 4))), c = Number(t.used || 0), l = Array.isArray(t.skills) ? t.skills : [], u = Array.isArray(t.preferredDirections) ? t.preferredDirections : [], d = Array.isArray(t.fusionCandidates) ? t.fusionCandidates : [], f = t.workMetrics || {}, p = Array.isArray(t.comboStats) ? t.comboStats : [], m = Number(t.skillFrequencyBoost ?? f.skillFrequencyBoost ?? 1), h = {
		"design-editor": "Design-Editor (Canvas & React)",
		"engine-editor": "Engine-Editor (Runtime & State)",
		"orchestrator-command": "Orchestrator (Delegation & Spawn)",
		"team-lead-design": "Team-Lead · Design",
		"team-lead-engine": "Team-Lead · Engine",
		"team-lead-qa": "Team-Lead · Prüfung",
		"atomizer-role": "Atomizer (Schnitt)",
		"compress-role": "Compressor (Kontext)",
		"distill-role": "Distill (Destillat)"
	}[t.specialization || f.specialization] || "", g = f.trendState === "rising" ? "steigend" : f.trendState === "declining" ? "fallend" : f.trackedRuns >= 2 ? "flach" : "neu", v = async (t) => {
		if (n?.fuseAgentSkills && !r) {
			i(t.id || "fuse");
			try {
				await n.fuseAgentSkills(e.id, t.skillIds);
			} catch (e) {
				n.showToast?.("Fehler: " + e.message);
			} finally {
				i("");
			}
		}
	};
	return /* @__PURE__ */ (0, P.jsxs)(P.Fragment, { children: [
		/* @__PURE__ */ (0, P.jsxs)("div", {
			className: "skill-section-head",
			children: [/* @__PURE__ */ (0, P.jsxs)("h2", { children: [
				"Skill-Pool (",
				c,
				" / ",
				s,
				" Slots voll)"
			] }), /* @__PURE__ */ (0, P.jsx)("button", {
				type: "button",
				className: "ghost skill-autofuse-toggle" + (t.autoFuse ? " on" : ""),
				disabled: a,
				onClick: async () => {
					if (n?.toggleAgentAutoFuse && !a) {
						o(!0);
						try {
							await n.toggleAgentAutoFuse(e.id, !t.autoFuse);
						} catch (e) {
							n.showToast?.("Fehler: " + e.message);
						} finally {
							o(!1);
						}
					}
				},
				children: t.autoFuse ? "Auto-Fusion: AN" : "Auto-Fusion: AUS"
			})]
		}),
		/* @__PURE__ */ (0, P.jsxs)("div", {
			className: "skill-telemetry-bar",
			"aria-label": "Arbeits-Telemetrie und Skill-Frequenz",
			children: [
				h ? /* @__PURE__ */ (0, P.jsxs)("div", {
					className: "skill-telem-cell",
					children: [/* @__PURE__ */ (0, P.jsx)("span", { children: "Bereich" }), /* @__PURE__ */ (0, P.jsx)("b", { children: h })]
				}) : null,
				/* @__PURE__ */ (0, P.jsxs)("div", {
					className: "skill-telem-cell",
					children: [/* @__PURE__ */ (0, P.jsx)("span", { children: "Median Q / E" }), /* @__PURE__ */ (0, P.jsxs)("b", { children: [
						Math.round((f.medianQuality ?? .5) * 100),
						"% / ",
						Math.round((f.medianEfficiency ?? .5) * 100),
						"%"
					] })]
				}),
				/* @__PURE__ */ (0, P.jsxs)("div", {
					className: "skill-telem-cell",
					children: [/* @__PURE__ */ (0, P.jsx)("span", { children: "Tendenz" }), /* @__PURE__ */ (0, P.jsxs)("b", {
						className: f.stagnating ? "is-warn" : f.trendState === "rising" ? "is-good" : "",
						children: [g, f.trackedRuns >= 2 ? ` (${f.trendDelta >= 0 ? "+" : ""}${Number(f.trendDelta || 0).toFixed(2)})` : ""]
					})]
				}),
				/* @__PURE__ */ (0, P.jsxs)("div", {
					className: "skill-telem-cell",
					children: [/* @__PURE__ */ (0, P.jsx)("span", { children: "Skill-Frequenz" }), /* @__PURE__ */ (0, P.jsxs)("b", {
						className: m > 1 ? "is-boost" : "",
						children: ["×", m.toFixed(2)]
					})]
				})
			]
		}),
		u.length ? /* @__PURE__ */ (0, P.jsxs)("div", {
			className: "skill-dir-row",
			"aria-label": "Bevorzugte Skill-Richtungen",
			children: [/* @__PURE__ */ (0, P.jsx)("span", {
				className: "skill-dir-kicker",
				children: "Stärken:"
			}), u.map((e) => /* @__PURE__ */ (0, P.jsxs)("span", {
				className: "skill-dir-badge",
				children: [
					e.icon,
					" ",
					e.label
				]
			}, e.id))]
		}) : null,
		/* @__PURE__ */ (0, P.jsx)("div", {
			className: "skill-grid",
			children: Array.from({ length: s }, (e, t) => {
				let n = l[t];
				if (!n) return /* @__PURE__ */ (0, P.jsxs)("div", {
					className: "skill-card is-empty",
					children: [/* @__PURE__ */ (0, P.jsxs)("div", {
						className: "skill-card-head",
						children: [/* @__PURE__ */ (0, P.jsx)("span", {
							className: "skill-card-icon",
							children: "+"
						}), /* @__PURE__ */ (0, P.jsxs)("b", { children: ["Leerer Slot ", t + 1] })]
					}), /* @__PURE__ */ (0, P.jsx)("div", {
						className: "meta",
						children: "Frei für den nächsten Lernimpuls"
					})]
				}, `empty-${t}`);
				let r = Math.max(4, Math.min(100, Number(n.progressPct || 0))), i = nt(n.animationSpec), a = n.lastActivatedAt ? new Date(n.lastActivatedAt).getTime() : 0, o = a > 0 && Date.now() - a < 3e4, s = Array.isArray(n.triggers) ? n.triggers.slice(0, 4) : [];
				return /* @__PURE__ */ (0, P.jsxs)("div", {
					className: "skill-card" + (n.isSecretPower ? " is-secret" : "") + (o ? " is-activated" : ""),
					style: {
						"--fx-c1": i.primaryColor,
						"--fx-c2": i.secondaryColor,
						"--fx-dur": `${i.durationMs}ms`
					},
					children: [
						/* @__PURE__ */ (0, P.jsxs)("div", {
							className: "skill-card-head",
							children: [
								/* @__PURE__ */ (0, P.jsx)("span", {
									className: "skill-card-icon",
									children: n.icon || "◆"
								}),
								/* @__PURE__ */ (0, P.jsx)("b", {
									title: n.name,
									children: n.name
								}),
								n.isWorkstyle ? /* @__PURE__ */ (0, P.jsx)("span", {
									className: "skill-workstyle-tag",
									children: "Arbeitsweise"
								}) : null,
								/* @__PURE__ */ (0, P.jsxs)("span", {
									className: "skill-lvl-tag",
									children: ["Lv.", n.level]
								})
							]
						}),
						/* @__PURE__ */ (0, P.jsxs)("div", {
							className: "skill-card-meta",
							children: [
								n.originWork,
								" · Gewicht ",
								Number(n.impactWeight ?? 1).toFixed(2),
								" · Nutzen ",
								Math.round(Number(n.utilityScore ?? .5) * 100),
								"% · ",
								n.activationCount || 0,
								"× aktiv"
							]
						}),
						/* @__PURE__ */ (0, P.jsx)(On, {
							spec: i,
							craftedBy: n.craftedBy
						}),
						s.length ? /* @__PURE__ */ (0, P.jsx)("div", {
							className: "skill-trigger-row",
							children: s.map((e) => /* @__PURE__ */ (0, P.jsx)("span", {
								className: "skill-trigger-pill",
								children: e
							}, e))
						}) : null,
						n.directive ? /* @__PURE__ */ (0, P.jsx)("div", {
							className: "skill-card-directive",
							children: n.directive
						}) : null,
						n.isSecretPower && n.fusedFrom?.length ? /* @__PURE__ */ (0, P.jsxs)("div", {
							className: "skill-secret-src",
							children: ["⚡ Bund: ", n.fusedFrom.join(" + ")]
						}) : null,
						/* @__PURE__ */ (0, P.jsx)("div", {
							className: "xp-bar skill-xp-bar",
							title: `${r}% bis Lv.${n.level + 1}`,
							children: /* @__PURE__ */ (0, P.jsx)("i", { style: { width: `${r}%` } })
						}),
						/* @__PURE__ */ (0, P.jsxs)("div", {
							className: "skill-card-foot",
							children: [/* @__PURE__ */ (0, P.jsxs)("span", { children: [
								n.xp,
								" / ",
								n.nextXp,
								" Skill-XP"
							] }), /* @__PURE__ */ (0, P.jsx)("span", { children: n.domainLabel || n.domain })]
						})
					]
				}, n.id || n.skillKey);
			})
		}),
		/* @__PURE__ */ (0, P.jsxs)("div", {
			className: "skill-fusion-box" + (t.fusionReady ? " is-ready" : ""),
			children: [/* @__PURE__ */ (0, P.jsxs)("div", {
				className: "skill-fusion-head",
				children: [/* @__PURE__ */ (0, P.jsx)("b", { children: "⚡ Secret Power Fusion" }), /* @__PURE__ */ (0, P.jsx)("span", {
					className: "meta",
					children: t.fusionReady ? "Redundanzen oder Synergien bereit" : d.length ? "Kompatible Skills können gebündelt werden" : "Mind. 2 verwandte Skills nötig"
				})]
			}), d.length ? d.slice(0, 3).map((e) => /* @__PURE__ */ (0, P.jsxs)("div", {
				className: "skill-fusion-row",
				children: [/* @__PURE__ */ (0, P.jsxs)("div", {
					className: "skill-fusion-info",
					children: [/* @__PURE__ */ (0, P.jsxs)("b", { children: [
						"⚡ ",
						e.targetName,
						" (Lv.",
						e.resultingLevel,
						")"
					] }), /* @__PURE__ */ (0, P.jsxs)("div", {
						className: "meta",
						children: [
							e.sourceNames.join(" + "),
							" · ",
							e.reason,
							" · +",
							e.freedSlots || 1,
							" Slot frei"
						]
					})]
				}), /* @__PURE__ */ (0, P.jsx)("button", {
					type: "button",
					className: "primary skill-fuse-btn",
					disabled: !!r,
					onClick: () => v(e),
					children: r === e.id ? "Fusioniert…" : "Fusionieren"
				})]
			}, e.id)) : /* @__PURE__ */ (0, P.jsx)("div", {
				className: "meta",
				children: "Noch keine passenden Skill-Paare im Pool."
			})]
		}),
		p.length ? /* @__PURE__ */ (0, P.jsxs)("div", {
			className: "skill-combo-box",
			children: [/* @__PURE__ */ (0, P.jsxs)("div", {
				className: "skill-fusion-head",
				children: [/* @__PURE__ */ (0, P.jsx)("b", { children: "◈ Min-Max Skill-Kombinationen" }), /* @__PURE__ */ (0, P.jsx)("span", {
					className: "meta",
					children: "Gewichtet nach Qualität & Effizienz"
				})]
			}), p.slice(0, 4).map((e) => /* @__PURE__ */ (0, P.jsxs)("div", {
				className: "skill-combo-row",
				children: [
					/* @__PURE__ */ (0, P.jsx)("b", { children: Array.isArray(e.skillNames) && e.skillNames.length ? e.skillNames.join(" + ") : e.comboKey }),
					/* @__PURE__ */ (0, P.jsxs)("span", { children: [
						e.samples,
						"× · Q ",
						Math.round((e.avgQuality ?? .5) * 100),
						"% / E ",
						Math.round((e.avgEfficiency ?? .5) * 100),
						"%"
					] }),
					/* @__PURE__ */ (0, P.jsxs)("span", {
						className: "skill-combo-weight",
						children: ["Gewicht ×", Number(e.comboWeight ?? 1).toFixed(2)]
					})
				]
			}, e.comboKey))]
		}) : null
	] });
}
function Mn({ payload: e, jobs: t, store: n }) {
	let { agent: r, history: i, progData: a } = e, o = a?.profile || null, s = o?.skillPool || null, c = a?.calibration || {}, l = o?.stats || {}, u = o?.receiptSummary || {}, d = Array.isArray(o?.history) ? o.history.slice(0, 25) : [], f = o ? o.nextThreshold !== null && o.nextThreshold !== void 0 ? Math.max(2, Math.min(100, Number(o.progressPct || 0))) : 100 : 0, p = o ? o.nextThreshold !== null && o.nextThreshold !== void 0 ? `${fe(o.xp)} / ${fe(o.nextThreshold)} XP (${o.progressPct}%)` : `${fe(o.xp)} XP (Maximalstufe)` : "", m = [
		["Rolle", r.role],
		["Owner", r.owner],
		["Status", r.state],
		["Instanz", r.id],
		["Seit", ue(r.createdAt)],
		["Ruhe seit", ue(r.retiredAt)],
		["Aufträge", String(r.jobs || 0)],
		["Tokens", fe(r.tokens || 0)]
	];
	return /* @__PURE__ */ (0, P.jsxs)(P.Fragment, { children: [
		/* @__PURE__ */ (0, P.jsx)(kn, {
			role: r.role,
			owner: r.owner,
			state: r.state
		}),
		/* @__PURE__ */ (0, P.jsx)("div", {
			className: "kv",
			children: m.map(([e, t]) => /* @__PURE__ */ (0, P.jsxs)(_.Fragment, { children: [/* @__PURE__ */ (0, P.jsx)("span", { children: e }), /* @__PURE__ */ (0, P.jsx)("span", { children: t })] }, e))
		}),
		/* @__PURE__ */ (0, P.jsx)(jn, {
			agent: r,
			skillPool: s,
			store: n
		}),
		/* @__PURE__ */ (0, P.jsx)("h2", { children: "Progression & Erfahrung" }),
		o ? /* @__PURE__ */ (0, P.jsxs)(P.Fragment, { children: [
			/* @__PURE__ */ (0, P.jsxs)("div", {
				className: "kv",
				children: [
					/* @__PURE__ */ (0, P.jsx)("span", { children: "Rang" }),
					/* @__PURE__ */ (0, P.jsxs)("span", { children: [
						"Stufe ",
						o.level,
						" / 4"
					] }),
					/* @__PURE__ */ (0, P.jsx)("span", { children: "XP" }),
					/* @__PURE__ */ (0, P.jsx)("span", { children: p }),
					/* @__PURE__ */ (0, P.jsx)("span", { children: "Leistungsbilanz" }),
					/* @__PURE__ */ (0, P.jsxs)("span", { children: [
						l.cleanJobs || 0,
						" sauber · ",
						l.warnJobs || 0,
						" mit Nacharbeit (-XP) · ",
						l.failedExperiences || 0,
						" Fehler"
					] }),
					/* @__PURE__ */ (0, P.jsx)("span", { children: "Muster-Bias" }),
					/* @__PURE__ */ (0, P.jsxs)("span", { children: [
						Number(o.activeBiasScore || 0).toFixed(1),
						" (",
						(o.biases || []).filter((e) => e.streak > 0).length,
						" aktiv)"
					] }),
					/* @__PURE__ */ (0, P.jsx)("span", { children: "Belegketten" }),
					/* @__PURE__ */ (0, P.jsxs)("span", { children: [
						u.fullChains || 0,
						" vollständig · ",
						u.pingsAnswered || 0,
						" beantwortet"
					] }),
					/* @__PURE__ */ (0, P.jsx)("span", { children: "Delegation & Stufen" }),
					/* @__PURE__ */ (0, P.jsxs)("span", { children: [
						l.delegations || 0,
						" Delegationen · ",
						l.missionStages || 0,
						" Mission-Stufen"
					] }),
					/* @__PURE__ */ (0, P.jsx)("span", { children: "Schwellen" }),
					/* @__PURE__ */ (0, P.jsxs)("span", { children: [
						(c.thresholds || [
							0,
							40,
							140,
							320
						]).join(" / "),
						" (",
						c.basis || "baseline",
						")"
					] })
				]
			}),
			/* @__PURE__ */ (0, P.jsx)("div", {
				className: "xp-bar",
				title: `${f}% im aktuellen Rang`,
				children: /* @__PURE__ */ (0, P.jsx)("i", { style: { width: `${f}%` } })
			}),
			/* @__PURE__ */ (0, P.jsx)("h2", { children: "Fehlermuster & Bias" }),
			Array.isArray(o.biases) && o.biases.length ? /* @__PURE__ */ (0, P.jsx)("div", {
				className: "bias-list",
				children: o.biases.map((e) => /* @__PURE__ */ (0, P.jsxs)("div", {
					className: "bias-card" + (e.streak > 0 ? " is-hot" : ""),
					children: [
						/* @__PURE__ */ (0, P.jsxs)("div", {
							className: "bias-card-head",
							children: [/* @__PURE__ */ (0, P.jsx)("b", { children: e.patternLabel }), /* @__PURE__ */ (0, P.jsxs)("span", {
								className: "bias-score",
								children: [
									"Bias ",
									Number(e.biasScore || 0).toFixed(1),
									" · ",
									e.streak > 0 ? `Serie ×${e.streak}` : "Gemeistert"
								]
							})]
						}),
						/* @__PURE__ */ (0, P.jsxs)("div", {
							className: "meta",
							children: [
								e.failCount || 0,
								"× Fehler (-",
								Math.abs(e.cumulativePenaltyXp || 0),
								" XP) · ",
								e.cleanAfterFail || 0,
								"× sauber gelöst (+",
								e.cumulativeBonusXp || 0,
								" Bonus-XP)"
							]
						}),
						e.lastDialogue ? /* @__PURE__ */ (0, P.jsx)("div", {
							className: "bias-directive",
							children: e.lastDialogue
						}) : null
					]
				}, e.patternKey))
			}) : /* @__PURE__ */ (0, P.jsx)("div", {
				className: "meta",
				style: { marginBottom: "12px" },
				children: "Keine aktiven Fehlermuster-Biases verzeichnet."
			}),
			/* @__PURE__ */ (0, P.jsx)("h2", { children: "Meilensteine" }),
			o.milestones?.length ? /* @__PURE__ */ (0, P.jsx)("div", {
				className: "milestone-list",
				children: o.milestones.map((e) => /* @__PURE__ */ (0, P.jsx)("span", {
					className: "milestone-pill",
					children: e.label
				}, e.id || e.label))
			}) : /* @__PURE__ */ (0, P.jsx)("div", {
				className: "meta",
				style: { marginBottom: "12px" },
				children: "Noch keine Meilensteine abgeschlossen."
			}),
			/* @__PURE__ */ (0, P.jsx)("h2", { children: "Warum hat dieser Agent XP erhalten?" }),
			/* @__PURE__ */ (0, P.jsx)("div", {
				className: "meta",
				style: { marginBottom: "6px" },
				children: "Bewertet werden nur Modellergebnisse & Arbeitsweise (+XP / Bonus-XP; -XP bei Nacharbeit/Wiederholungsfehlern). Daemon-Abbrüche & RPM-Limits bleiben 0 XP neutral."
			}),
			d.length ? /* @__PURE__ */ (0, P.jsx)("div", {
				className: "hist",
				children: d.map((e, t) => {
					let n = Number(e.xpDelta || 0);
					return /* @__PURE__ */ (0, P.jsxs)("div", {
						className: "hist-row prog-row",
						children: [
							/* @__PURE__ */ (0, P.jsx)("b", {
								title: e.sourceKey || "",
								children: e.reason
							}),
							/* @__PURE__ */ (0, P.jsx)("span", {
								className: n > 0 ? "xp-pos" : n < 0 ? "xp-neg" : "xp-zero",
								children: n > 0 ? `+${n} XP` : n < 0 ? `${n} XP` : "0 XP · Historie"
							}),
							/* @__PURE__ */ (0, P.jsxs)("span", { children: [e.eventId ? `#${e.eventId}` : "DB", e.refId ? ` · ${String(e.refId).slice(-8)}` : ""] }),
							/* @__PURE__ */ (0, P.jsx)("span", { children: ue(e.createdAt) })
						]
					}, e.sourceKey || e.id || t);
				})
			}) : /* @__PURE__ */ (0, P.jsx)("div", {
				className: "meta",
				children: "Noch keine terminalen Ereignisse verbucht."
			})
		] }) : /* @__PURE__ */ (0, P.jsx)("div", {
			className: "meta",
			style: { marginBottom: "12px" },
			children: "Noch keine Progressionsdaten erfasst."
		}),
		/* @__PURE__ */ (0, P.jsx)("h2", { children: "Übergaben" }),
		/* @__PURE__ */ (0, P.jsxs)("div", {
			className: "meta",
			style: { marginBottom: "4px" },
			children: [
				"main → ",
				r.role,
				" · letzte Aufträge"
			]
		}),
		/* @__PURE__ */ (0, P.jsx)("div", {
			className: "hist",
			children: t.filter((e) => e.agentId === r.id).slice(0, 6).map((e) => /* @__PURE__ */ (0, P.jsxs)("div", {
				className: "hist-row",
				children: [
					/* @__PURE__ */ (0, P.jsx)("b", {
						title: e.task || "",
						children: (e.task || "").slice(0, 22) || "—"
					}),
					/* @__PURE__ */ (0, P.jsx)("span", { children: e.status || e.state }),
					/* @__PURE__ */ (0, P.jsxs)("span", { children: [fe(e.tokens || 0), " tok"] }),
					/* @__PURE__ */ (0, P.jsxs)("span", { children: [
						Math.round((e.contextWindow || 0) / 1024),
						"k · ",
						Math.round((e.contextBytes || 0) / 1024),
						"k ctx"
					] })
				]
			}, e.id))
		}),
		/* @__PURE__ */ (0, P.jsx)("h2", { children: "Owner-History" }),
		/* @__PURE__ */ (0, P.jsx)("div", {
			className: "hist",
			children: i.map((e) => /* @__PURE__ */ (0, P.jsxs)("div", {
				className: "hist-row",
				children: [
					/* @__PURE__ */ (0, P.jsx)("b", { children: e.owner }),
					/* @__PURE__ */ (0, P.jsx)("span", { children: ue(e.createdAt) }),
					/* @__PURE__ */ (0, P.jsx)("span", { children: e.retiredAt ? `bis ${ue(e.retiredAt)}` : "aktiv" }),
					/* @__PURE__ */ (0, P.jsxs)("span", { children: [e.jobs || 0, " jobs"] })
				]
			}, e.id))
		}),
		/* @__PURE__ */ (0, P.jsx)("h2", { children: "Instanz" }),
		/* @__PURE__ */ (0, P.jsx)("pre", { children: r.id })
	] });
}
function Nn({ store: e, thread: t }) {
	let [n, r] = (0, _.useState)(""), [i, a] = (0, _.useState)(!1), o = async () => {
		let i = n.trim();
		if (i) try {
			await e.replyThread(t.id, i), r("");
		} catch (t) {
			e.showToast("Fehler: " + t.message);
		}
	}, s = async () => {
		if (e?.closeThread && !i) {
			a(!0);
			try {
				await e.closeThread(t.id);
			} catch (t) {
				e.showToast("Fehler: " + t.message);
			} finally {
				a(!1);
			}
		}
	}, c = se(t.author) && se(t.author) !== t.author ? `${se(t.author)} (${t.author})` : t.author || "main", l = Object.entries(t.receipts || {});
	return /* @__PURE__ */ (0, P.jsxs)(P.Fragment, { children: [
		/* @__PURE__ */ (0, P.jsxs)("div", {
			className: "dossier-thread-head",
			children: [
				/* @__PURE__ */ (0, P.jsx)(Rt, {
					role: t.author,
					size: 36
				}),
				/* @__PURE__ */ (0, P.jsxs)("div", {
					className: "dossier-thread-meta",
					children: [/* @__PURE__ */ (0, P.jsx)("h2", { children: t.title }), /* @__PURE__ */ (0, P.jsxs)("div", {
						className: "meta",
						children: [
							c,
							" · ",
							ue(t.createdAt),
							" ·",
							" ",
							/* @__PURE__ */ (0, P.jsx)("span", {
								className: `thread-tag ${t.status === "closed" ? "ergebnis" : "frage"}`,
								children: t.status === "closed" ? "ergebnis" : "offen"
							})
						]
					})]
				}),
				t.status !== "closed" && e?.closeThread ? /* @__PURE__ */ (0, P.jsx)("button", {
					type: "button",
					className: "ghost",
					disabled: i,
					onClick: s,
					children: i ? "schließt…" : "als Ergebnis schließen"
				}) : null
			]
		}),
		/* @__PURE__ */ (0, P.jsx)("div", {
			className: "dossier-thread-comments",
			children: (t.comments || []).length ? (t.comments || []).map((e, t) => /* @__PURE__ */ (0, P.jsxs)("div", {
				className: "comment dossier-comment-card",
				children: [/* @__PURE__ */ (0, P.jsx)(Rt, {
					role: e.author,
					size: 22
				}), /* @__PURE__ */ (0, P.jsxs)("div", {
					className: "txt",
					children: [/* @__PURE__ */ (0, P.jsxs)("div", {
						className: "dossier-comment-head",
						children: [/* @__PURE__ */ (0, P.jsx)("b", { children: se(e.author) || e.author }), e.createdAt ? /* @__PURE__ */ (0, P.jsx)("span", {
							className: "meta",
							children: ue(e.createdAt)
						}) : null]
					}), /* @__PURE__ */ (0, P.jsx)("div", { children: e.body })]
				})]
			}, e.id || t)) : /* @__PURE__ */ (0, P.jsx)("div", {
				className: "meta",
				children: "Noch keine Antworten in diesem Thread."
			})
		}),
		l.length ? /* @__PURE__ */ (0, P.jsxs)(P.Fragment, { children: [/* @__PURE__ */ (0, P.jsx)("h2", {
			style: { marginTop: "14px" },
			children: "Zustellung & Belege"
		}), /* @__PURE__ */ (0, P.jsx)("div", {
			className: "hist",
			children: l.map(([e, t]) => /* @__PURE__ */ (0, P.jsxs)("div", {
				className: "hist-row",
				children: [
					/* @__PURE__ */ (0, P.jsx)("b", { children: se(e) || e }),
					/* @__PURE__ */ (0, P.jsx)("span", { children: t.fetchedAt ? "abgerufen" : "zugestellt" }),
					/* @__PURE__ */ (0, P.jsx)("span", { children: t.seenAt ? "gelesen" : "—" }),
					/* @__PURE__ */ (0, P.jsx)("span", { children: t.answeredAt ? "geantwortet" : "—" })
				]
			}, e))
		})] }) : null,
		/* @__PURE__ */ (0, P.jsx)("h2", {
			style: { marginTop: "14px" },
			children: "Antwort als Leitstand"
		}),
		/* @__PURE__ */ (0, P.jsx)("textarea", {
			id: "reply",
			rows: 4,
			placeholder: "Antwort schreiben (Strg+Enter zum Senden)",
			style: { width: "100%" },
			value: n,
			onChange: (e) => r(e.target.value),
			onKeyDown: (e) => {
				(e.ctrlKey || e.metaKey) && e.key === "Enter" && (e.preventDefault(), o());
			}
		}),
		/* @__PURE__ */ (0, P.jsx)("div", {
			style: {
				marginTop: "8px",
				display: "flex",
				gap: "8px",
				alignItems: "center"
			},
			children: /* @__PURE__ */ (0, P.jsx)("button", {
				className: "primary",
				id: "reply-send",
				type: "button",
				onClick: o,
				children: "senden"
			})
		})
	] });
}
function Pn({ store: e, stageBridge: t }) {
	let n = x(e, (e) => e.perfSnap) || t?.getPerfSnap?.() || {}, r = t?.getLayerTelemetry?.() || {}, i = {
		...n,
		...r
	}, a = i.hw || {}, o = {
		full: "Voll (volle Effekte)",
		spar: "Spar (reduzierte Dichte)",
		not: "Not (minimal / Ereignisimpuls)",
		"reduced-motion": "Reduced-Motion (statisch)"
	}[i.tier] || i.tier || "full", s = i.webglActive ? `aktiv${i.gpuMs !== null && i.gpuMs !== void 0 ? ` · ${i.gpuMs} ms` : ""}` : `Fallback SVG/CSS${i.webglFallbackReason ? ` (${i.webglFallbackReason})` : ""}`, c = i.canvasActive ? `aktiv · ${i.canvasParticles || 0} Partikel` : "Fallback SVG-Kanten";
	return /* @__PURE__ */ (0, P.jsxs)(P.Fragment, { children: [
		/* @__PURE__ */ (0, P.jsxs)("div", {
			className: "kv",
			children: [
				/* @__PURE__ */ (0, P.jsx)("span", { children: "Aktives Profil" }),
				/* @__PURE__ */ (0, P.jsx)("span", { children: o }),
				/* @__PURE__ */ (0, P.jsx)("span", { children: "Modus" }),
				/* @__PURE__ */ (0, P.jsx)("span", { children: i.mode || "auto" }),
				/* @__PURE__ */ (0, P.jsx)("span", { children: "FPS" }),
				/* @__PURE__ */ (0, P.jsx)("span", { children: i.fps !== null && i.fps !== void 0 ? String(i.fps) : "wird gemessen / n/a" }),
				/* @__PURE__ */ (0, P.jsx)("span", { children: "CPU / RAM" }),
				/* @__PURE__ */ (0, P.jsx)("span", { children: `${a.cores || "?"} Kerne · ${a.memoryGb ? `${a.memoryGb} GB` : "RAM n/a"}` }),
				/* @__PURE__ */ (0, P.jsx)("span", { children: "Long Tasks" }),
				/* @__PURE__ */ (0, P.jsx)("span", { children: `${i.longTasks || 0} (${i.longTaskMs || 0} ms)` }),
				/* @__PURE__ */ (0, P.jsx)("span", { children: "JS-Heap" }),
				/* @__PURE__ */ (0, P.jsx)("span", { children: i.heapUsedMb !== null && i.heapUsedMb !== void 0 ? `${i.heapUsedMb} MB` : "n/a" }),
				/* @__PURE__ */ (0, P.jsx)("span", { children: "L1 WebGL" }),
				/* @__PURE__ */ (0, P.jsx)("span", { children: s }),
				/* @__PURE__ */ (0, P.jsx)("span", { children: "L2 Canvas" }),
				/* @__PURE__ */ (0, P.jsx)("span", { children: c }),
				/* @__PURE__ */ (0, P.jsx)("span", { children: "L3 SVG Diff" }),
				/* @__PURE__ */ (0, P.jsx)("span", { children: `${i.l3DomReused || 0} wiederverwendet · ${i.l3DomRecreated || 0} aktualisiert` }),
				/* @__PURE__ */ (0, P.jsx)("span", { children: "Reduced-Motion" }),
				/* @__PURE__ */ (0, P.jsx)("span", { children: a.reducedMotion ? "aktiv" : "aus" }),
				/* @__PURE__ */ (0, P.jsx)("span", { children: "Sichtbarkeit" }),
				/* @__PURE__ */ (0, P.jsx)("span", { children: i.hidden ? "pausiert (Tab verborgen)" : "sichtbar" }),
				/* @__PURE__ */ (0, P.jsx)("span", { children: "Aktive Effekte" }),
				/* @__PURE__ */ (0, P.jsx)("span", { children: `${i.activeFx || 0} aktiv · ${i.droppedFx || 0} uebersprungen` })
			]
		}),
		/* @__PURE__ */ (0, P.jsx)("h2", { children: "Profilsteuerung" }),
		/* @__PURE__ */ (0, P.jsx)("div", {
			className: "cfgbox",
			children: /* @__PURE__ */ (0, P.jsx)("div", {
				className: "cfgrow",
				children: [
					"auto",
					"full",
					"spar",
					"not"
				].map((e) => /* @__PURE__ */ (0, P.jsx)("button", {
					className: (i.mode === e ? "primary" : "ghost") + " perf-mode",
					"data-mode": e,
					type: "button",
					onClick: () => t?.setPerfMode?.(e),
					children: e
				}, e))
			})
		})
	] });
}
function Fn({ store: e, status: t }) {
	let n = Array.isArray(t?.jobs) ? t.jobs : [], r = new Map(n.map((e) => [e.id, e])), i = et(n), a = (e) => {
		if (e.error) return String(e.error);
		if (e.state === "waiting") {
			let t = e.parentId ? r.get(e.parentId) : null;
			return t ? `wartet auf Kind-Auftraege (${t.role})` : "wartet auf Kind-Auftraege";
		}
		return e.cancelRequested ? "Abbruch angefordert" : e.exit !== null && e.exit !== void 0 && Number(e.exit) !== 0 ? `Exit ${e.exit}` : "—";
	};
	return /* @__PURE__ */ (0, P.jsxs)(P.Fragment, { children: [/* @__PURE__ */ (0, P.jsxs)("div", {
		className: "kv",
		children: [/* @__PURE__ */ (0, P.jsx)("span", { children: "Phasen" }), /* @__PURE__ */ (0, P.jsx)("span", { children: `eingereiht ${i.queued} · läuft ${i.running} · wartet ${i.waiting} · prüfung ${i.verifying} · fertig ${i.terminal}` })]
	}), n.length ? /* @__PURE__ */ (0, P.jsx)("div", {
		className: "jobtable-wrap",
		children: /* @__PURE__ */ (0, P.jsxs)("table", {
			className: "jobtable",
			children: [/* @__PURE__ */ (0, P.jsx)("thead", { children: /* @__PURE__ */ (0, P.jsxs)("tr", { children: [
				/* @__PURE__ */ (0, P.jsx)("th", { children: "Rolle / ID" }),
				/* @__PURE__ */ (0, P.jsx)("th", { children: "Phase" }),
				/* @__PURE__ */ (0, P.jsx)("th", { children: "Delegation" }),
				/* @__PURE__ */ (0, P.jsx)("th", { children: "Wartegrund" }),
				/* @__PURE__ */ (0, P.jsx)("th", { children: "Dauer" }),
				/* @__PURE__ */ (0, P.jsx)("th", { children: "Tokens" })
			] }) }), /* @__PURE__ */ (0, P.jsx)("tbody", { children: n.map((t) => {
				let n = $e(t), i = t.parentId ? r.get(t.parentId) : null, o = t.parentId ? i ? `${i.role} (${String(t.parentId).slice(-6)})` : String(t.parentId).slice(-6) : "—", s = Number(t.tokens || 0), c = Number(t.completion || 0);
				return /* @__PURE__ */ (0, P.jsxs)("tr", {
					"data-job": t.id,
					style: { cursor: "pointer" },
					onClick: () => e.openJobDossier(t.id),
					children: [
						/* @__PURE__ */ (0, P.jsx)("td", { children: /* @__PURE__ */ (0, P.jsxs)("span", {
							className: "who",
							children: [/* @__PURE__ */ (0, P.jsx)(Rt, {
								role: t.role,
								size: 18
							}), /* @__PURE__ */ (0, P.jsxs)("span", { children: [
								/* @__PURE__ */ (0, P.jsx)("b", { children: t.role }),
								/* @__PURE__ */ (0, P.jsx)("br", {}),
								/* @__PURE__ */ (0, P.jsx)("span", {
									className: "meta",
									children: String(t.id).slice(-10)
								})
							] })]
						}) }),
						/* @__PURE__ */ (0, P.jsx)("td", { children: /* @__PURE__ */ (0, P.jsx)("span", {
							className: `badge ${n.outcome}`,
							children: n.label
						}) }),
						/* @__PURE__ */ (0, P.jsx)("td", {
							className: "meta",
							children: o
						}),
						/* @__PURE__ */ (0, P.jsx)("td", {
							className: "meta",
							children: a(t)
						}),
						/* @__PURE__ */ (0, P.jsx)("td", {
							className: "meta",
							children: me(t)
						}),
						/* @__PURE__ */ (0, P.jsxs)("td", {
							className: "meta",
							children: [
								fe(s + c),
								" (",
								fe(s),
								"/",
								fe(c),
								")"
							]
						})
					]
				}, t.id);
			}) })]
		})
	}) : /* @__PURE__ */ (0, P.jsx)("div", {
		className: "meta",
		children: "Keine Vorgänge erfasst."
	})] });
}
function In({ store: e, stageBridge: t }) {
	let n = x(e, e.selectors.drawer), r = x(e, (e) => e.status?.jobs || []), i = x(e, (e) => e.status), a = (0, _.useRef)(null), o = (0, _.useRef)(null), s = (0, _.useRef)(null), c = (0, _.useRef)(null), l = (0, _.useRef)(!1);
	return (0, _.useEffect)(() => {
		if (n.open && n.kind === "config") {
			let e = new AbortController();
			return En(n.payload?.focusProvider || null, { signal: e.signal }), () => {
				e.abort(), o.current && (o.current.innerHTML = "");
			};
		}
	}, [
		n.open,
		n.kind,
		n.payload
	]), (0, _.useEffect)(() => {
		let e = l.current;
		if (!e && n.open) {
			let e = n.returnToId ? document.getElementById(n.returnToId) : null, t = document.activeElement, r = e || (t && t !== document.body && !a.current?.contains(t) ? t : null);
			c.current = r && typeof r.focus == "function" ? r : null, t && !a.current?.contains(t) && s.current?.focus?.();
		} else if (e && !n.open) {
			let e = c.current && document.contains(c.current) ? c.current : n.returnToId ? document.getElementById(n.returnToId) : null;
			c.current = null, e && typeof e.focus == "function" && e.focus();
		}
		l.current = n.open;
	}, [n.open, n.returnToId]), /* @__PURE__ */ (0, P.jsxs)("aside", {
		ref: a,
		className: "drawer" + (n.open ? " open" : ""),
		id: "drawer",
		"data-kind": n.open && n.kind || void 0,
		"aria-hidden": n.open ? "false" : "true",
		"aria-label": "Akte",
		children: [/* @__PURE__ */ (0, P.jsxs)("header", { children: [/* @__PURE__ */ (0, P.jsx)("h2", {
			id: "drawer-title",
			children: n.title || "Akte"
		}), /* @__PURE__ */ (0, P.jsx)("button", {
			ref: s,
			className: "ghost",
			id: "drawer-close",
			type: "button",
			onClick: () => {
				document.activeElement && a.current?.contains(document.activeElement) && document.activeElement.blur(), e.closeDrawer();
			},
			children: "esc"
		})] }), /* @__PURE__ */ (0, P.jsxs)("div", {
			className: "body",
			id: "drawer-body",
			ref: o,
			children: [
				n.open && n.kind === "job" && n.payload ? /* @__PURE__ */ (0, P.jsx)(An, {
					job: n.payload,
					store: e
				}) : null,
				n.open && n.kind === "agent" && n.payload ? /* @__PURE__ */ (0, P.jsx)(Mn, {
					payload: n.payload,
					jobs: r,
					store: e
				}) : null,
				n.open && n.kind === "thread" && n.payload ? /* @__PURE__ */ (0, P.jsx)(Nn, {
					store: e,
					thread: n.payload
				}) : null,
				n.open && n.kind === "history" && Array.isArray(n.payload) ? n.payload.length ? /* @__PURE__ */ (0, P.jsx)("div", {
					className: "hist",
					children: n.payload.map((t) => /* @__PURE__ */ (0, P.jsxs)("div", {
						className: "hist-row",
						"data-retired": t.id,
						role: "button",
						tabIndex: 0,
						style: { cursor: "pointer" },
						onClick: () => e.openAgentDossier(t.id),
						onKeyDown: (n) => {
							(n.key === "Enter" || n.key === " ") && (n.preventDefault(), e.openAgentDossier(t.id));
						},
						children: [
							/* @__PURE__ */ (0, P.jsx)("b", { children: t.role }),
							/* @__PURE__ */ (0, P.jsx)("span", { children: t.owner }),
							/* @__PURE__ */ (0, P.jsxs)("span", { children: [
								ue(t.createdAt),
								" – ",
								ue(t.retiredAt)
							] }),
							/* @__PURE__ */ (0, P.jsxs)("span", { children: [t.jobs || 0, " jobs"] })
						]
					}, t.id))
				}) : /* @__PURE__ */ (0, P.jsx)("div", {
					className: "meta",
					children: "Noch kein Agent im Ruhestand."
				}) : null,
				n.open && n.kind === "perf" ? /* @__PURE__ */ (0, P.jsx)(Pn, {
					store: e,
					stageBridge: t
				}) : null,
				n.open && n.kind === "github" ? /* @__PURE__ */ (0, P.jsx)(Dn, { store: e }) : null,
				n.open && n.kind === "jobtable" ? /* @__PURE__ */ (0, P.jsx)(Fn, {
					store: e,
					status: i
				}) : null
			]
		})]
	});
}
Object.freeze({
	mode: "manual",
	tone: "sachlich",
	remote: "origin",
	base: "main",
	identityName: "VANNON091118",
	identityEmail: "vannon.fs1993@gmail.com",
	cleanupTmp: !0
});
function Ln(e) {
	return {
		ready: "Freigabe wartet",
		awaiting_release: "Loops fertig · Push wartet",
		awaiting_pr: "Push erledigt · PR wartet",
		running: "Git laeuft",
		complete: "abgeschlossen",
		blocked: "blockiert",
		failed: "fehlgeschlagen"
	}[e] || e;
}
// factory/web/ReleaseModal.jsx
function Rn({ store: e }) {
	let t = x(e, e.selectors.release), n = (0, _.useRef)(null), r = (0, _.useRef)(null), i = (0, _.useRef)(!1), [a, o] = (0, _.useState)(""), s = t.current;
	(0, _.useEffect)(() => {
		s && o(s.commitMessage || s.evidence || "");
	}, [
		s?.id,
		s?.commitMessage,
		s?.evidence
	]), (0, _.useEffect)(() => {
		let e = i.current;
		if (!e && t.open) {
			let e = t.returnToId ? document.getElementById(t.returnToId) : document.activeElement;
			r.current = e && e !== document.body && typeof e.focus == "function" ? e : null, t.returnToId && n.current?.focus?.();
		} else if (e && !t.open) {
			let e = r.current && document.contains(r.current) ? r.current : document.getElementById("release-open");
			r.current = null, e && typeof e.focus == "function" ? e.focus() : document.activeElement?.blur?.();
		}
		i.current = t.open;
	}, [t.open, t.returnToId]);
	let c = !!(s?.branch && s?.base && s.branch !== s.base), l = s ? [
		`${s.scopeType}:${s.scopeId}`,
		s.sessionId ? `session ${s.sessionId}` : "",
		s.mode === "autonomous" ? "autonom" : "manuell",
		s.branch ? `branch ${s.branch}` : "",
		s.remote ? `remote ${s.remote}` : "",
		`${s.jobCount} Schritte`,
		`${s.fileCount} Dateien`
	].filter(Boolean).join(" · ") : "—", u = async (n) => {
		if (t.busy || !s) return;
		if (n === "close") {
			e.closeReleaseModal();
			return;
		}
		if (n === "refresh") {
			await e.prepareRelease();
			return;
		}
		let r = (s.operations || []).some((e) => e.action === "push" && e.status === "ok"), i = n === "retry" ? s.prUrl ? ["merge"] : r ? ["pr"] : ["commit", "push"] : n === "push" ? ["commit", "push"] : n === "pr" ? s.state === "awaiting_pr" ? ["pr"] : [
			"commit",
			"push",
			"pr"
		] : s.state === "awaiting_pr" ? ["pr", "merge"] : [
			"commit",
			"push",
			"pr",
			"merge"
		];
		await e.approveRelease(i, a);
	};
	return /* @__PURE__ */ (0, P.jsx)("div", {
		className: "release-overlay" + (t.open ? " open" : ""),
		id: "release-modal",
		"aria-hidden": t.open ? "false" : "true",
		role: "dialog",
		"aria-modal": "true",
		"aria-labelledby": "release-title",
		onClick: (t) => {
			t.target.id === "release-modal" && e.closeReleaseModal();
		},
		children: /* @__PURE__ */ (0, P.jsxs)("div", {
			className: "release-window",
			children: [/* @__PURE__ */ (0, P.jsxs)("header", { children: [/* @__PURE__ */ (0, P.jsxs)("div", { children: [/* @__PURE__ */ (0, P.jsx)("span", {
				className: "label",
				children: "Release-Gate"
			}), /* @__PURE__ */ (0, P.jsx)("h2", {
				id: "release-title",
				children: s ? `Freigabe · ${Ln(s.state)}` : "Freigabe"
			})] }), /* @__PURE__ */ (0, P.jsx)("button", {
				ref: n,
				className: "ghost",
				type: "button",
				id: "release-close",
				onClick: () => e.closeReleaseModal(),
				children: "später"
			})] }), /* @__PURE__ */ (0, P.jsxs)("div", {
				className: "release-body",
				children: [
					/* @__PURE__ */ (0, P.jsx)("div", {
						className: "release-queue",
						id: "release-queue",
						children: t.queueError ? /* @__PURE__ */ (0, P.jsxs)("div", {
							className: "meta",
							children: [
								"Freigaben nicht lesbar — Stand unbekannt (",
								t.queueError,
								"). Neuer Versuch beim naechsten Poll."
							]
						}) : t.queue.map((t) => /* @__PURE__ */ (0, P.jsx)("button", {
							type: "button",
							"data-release-id": t.id,
							className: s?.id === t.id ? "active" : void 0,
							onClick: () => e.openReleaseById(t.id, { returnToId: "release-open" }),
							children: `${t.scopeType || "?"} · ${Ln(t.state)} · ${String(t.evidence || t.id).slice(0, 52)}`
						}, t.id))
					}),
					/* @__PURE__ */ (0, P.jsx)("div", {
						className: "release-meta",
						id: "release-meta",
						children: l
					}),
					/* @__PURE__ */ (0, P.jsx)("div", {
						className: "release-evidence",
						id: "release-evidence",
						children: s?.evidence || "Keine Destill-Evidenz."
					}),
					/* @__PURE__ */ (0, P.jsxs)("div", {
						className: "release-controls",
						children: [/* @__PURE__ */ (0, P.jsxs)("label", {
							className: "label",
							children: ["Ton", /* @__PURE__ */ (0, P.jsxs)("select", {
								id: "release-tone",
								"aria-label": "Destill-Ton",
								value: s?.tone || "sachlich",
								onChange: (t) => e.setReleaseTone(t.target.value).catch((t) => e.showToast("Ton nicht gespeichert: " + t.message)),
								children: [
									/* @__PURE__ */ (0, P.jsx)("option", {
										value: "sachlich",
										children: "sachlich"
									}),
									/* @__PURE__ */ (0, P.jsx)("option", {
										value: "knapp",
										children: "knapp"
									}),
									/* @__PURE__ */ (0, P.jsx)("option", {
										value: "sarkastisch",
										children: "sarkastisch"
									})
								]
							})]
						}), /* @__PURE__ */ (0, P.jsxs)("label", {
							className: "label",
							children: ["Modus", /* @__PURE__ */ (0, P.jsxs)("select", {
								id: "release-mode",
								"aria-label": "Release-Modus",
								value: t.config?.mode ?? "",
								onChange: (t) => e.setReleaseMode(t.target.value).catch((t) => e.showToast("Modus nicht gespeichert: " + t.message)),
								children: [
									t.config?.mode === "" ? /* @__PURE__ */ (0, P.jsx)("option", {
										value: "",
										children: "Modus unbekannt (nicht lesbar)"
									}) : null,
									/* @__PURE__ */ (0, P.jsx)("option", {
										value: "manual",
										children: "manuell"
									}),
									/* @__PURE__ */ (0, P.jsx)("option", {
										value: "autonomous",
										children: "autonom (Push, PR bleibt Pflicht)"
									})
								]
							})]
						})]
					}),
					/* @__PURE__ */ (0, P.jsx)("div", {
						className: "release-diffstat",
						id: "release-diffstat",
						children: s ? `${s.diffStat || "Keine Diffstatistik"}${s.diffTruncated ? " · Diff gekuerzt: Commit blockiert, bitte Aenderungen aufteilen" : ""}${s.error ? ` · ${s.error}` : ""}` : "—"
					}),
					/* @__PURE__ */ (0, P.jsx)("pre", {
						className: "release-diff",
						id: "release-diff",
						children: s ? s.diff || "(kein Diff — Arbeitsbaum sauber oder bereits gepusht)" : "Diff wird geladen…"
					}),
					/* @__PURE__ */ (0, P.jsx)("label", {
						className: "release-commit-label",
						htmlFor: "release-commit",
						children: "Commit-Nachricht (nur bei ungepushtem Arbeitsstand)"
					}),
					/* @__PURE__ */ (0, P.jsx)("input", {
						id: "release-commit",
						maxLength: 180,
						placeholder: "Eine Zeile; der Body wird aus Evidenz und Diff erzeugt",
						value: a,
						onChange: (e) => o(e.target.value)
					}),
					/* @__PURE__ */ (0, P.jsx)("div", {
						className: "release-status" + (t.statusBad ? " bad" : ""),
						id: "release-status",
						role: "status",
						children: t.status
					}),
					/* @__PURE__ */ (0, P.jsx)("div", {
						className: "release-actions",
						id: "release-actions",
						children: s?.state === "ready" ? /* @__PURE__ */ (0, P.jsxs)(P.Fragment, { children: [
							/* @__PURE__ */ (0, P.jsx)("button", {
								className: "primary",
								type: "button",
								disabled: t.busy,
								"data-rel-action": "push",
								onClick: () => u("push"),
								children: "Push"
							}),
							/* @__PURE__ */ (0, P.jsx)("button", {
								type: "button",
								disabled: t.busy || !c,
								title: c ? void 0 : `Arbeitsbranch fehlt: PR braucht einen Branch ungleich ${s.base || "main"}`,
								"data-rel-action": "pr",
								onClick: () => u("pr"),
								children: "Push + PR"
							}),
							/* @__PURE__ */ (0, P.jsx)("button", {
								type: "button",
								disabled: t.busy || !c,
								"data-rel-action": "merge",
								onClick: () => u("merge"),
								children: "Push + PR + Merge"
							})
						] }) : s?.state === "awaiting_pr" ? /* @__PURE__ */ (0, P.jsxs)(P.Fragment, { children: [/* @__PURE__ */ (0, P.jsx)("button", {
							className: "primary",
							type: "button",
							disabled: t.busy,
							"data-rel-action": "pr",
							onClick: () => u("pr"),
							children: "PR erstellen · abschließen"
						}), /* @__PURE__ */ (0, P.jsx)("button", {
							type: "button",
							disabled: t.busy,
							"data-rel-action": "merge",
							onClick: () => u("merge"),
							children: "PR + Merge"
						})] }) : s?.state === "blocked" || s?.state === "failed" ? /* @__PURE__ */ (0, P.jsxs)(P.Fragment, { children: [
							/* @__PURE__ */ (0, P.jsx)("button", {
								className: "primary",
								type: "button",
								disabled: t.busy,
								"data-rel-action": "refresh",
								onClick: () => u("refresh"),
								children: "Stand neu einlesen"
							}),
							/* @__PURE__ */ (0, P.jsx)("button", {
								type: "button",
								disabled: t.busy,
								"data-rel-action": "retry",
								onClick: () => u("retry"),
								children: "Erneut versuchen"
							}),
							/* @__PURE__ */ (0, P.jsx)("button", {
								type: "button",
								"data-rel-action": "close",
								onClick: () => u("close"),
								children: "schließen"
							})
						] }) : /* @__PURE__ */ (0, P.jsx)("button", {
							type: "button",
							"data-rel-action": "close",
							onClick: () => u("close"),
							children: "schließen"
						})
					})
				]
			})]
		})
	});
}
// factory/web/LevelPopup.jsx
var zn = 4600;
function Bn({ store: e }) {
	let t = x(e, (e) => e.progression), n = (0, _.useRef)(/* @__PURE__ */ new Map()), r = (0, _.useRef)(/* @__PURE__ */ new Set()), [i, a] = (0, _.useState)([]);
	return (0, _.useEffect)(() => {
		let { levels: e, raised: i } = Tt(n.current, t);
		if (n.current = e, !i.length) return;
		let o = i.map((e) => ({
			...e,
			id: e.role + ":" + e.level + ":" + Date.now()
		}));
		a((e) => [...e, ...o].slice(-5));
		for (let e of o) {
			let t = setTimeout(() => {
				r.current.delete(t), a((t) => t.filter((t) => t.id !== e.id));
			}, zn);
			r.current.add(t);
		}
	}, [t]), (0, _.useEffect)(() => () => {
		for (let e of r.current) clearTimeout(e);
		r.current.clear();
	}, []), /* @__PURE__ */ (0, P.jsx)("div", {
		className: "l4-level-popups",
		"aria-live": "polite",
		children: i.map((e) => {
			let t = Ve(e.role);
			return /* @__PURE__ */ (0, P.jsxs)("div", {
				className: "l4-level-popup",
				children: [/* @__PURE__ */ (0, P.jsx)("span", {
					className: "l4-lp-glyph",
					"aria-hidden": "true",
					children: t?.glyph || "◆"
				}), /* @__PURE__ */ (0, P.jsxs)("span", {
					className: "l4-lp-copy",
					children: [/* @__PURE__ */ (0, P.jsx)("b", { children: t?.name || e.role }), /* @__PURE__ */ (0, P.jsxs)("span", { children: ["Level ", e.level] })]
				})]
			}, e.id);
		})
	});
}
// factory/web/GuildLevelPopup.jsx
var Vn = 4600;
function Hn({ store: e }) {
	let t = x(e, (e) => e.guild?.team || []), n = (0, _.useRef)(/* @__PURE__ */ new Map()), r = (0, _.useRef)(!1), i = (0, _.useRef)(/* @__PURE__ */ new Set()), [a, o] = (0, _.useState)([]);
	return (0, _.useEffect)(() => {
		if (!t.length) return;
		let e = [], a = /* @__PURE__ */ new Map();
		for (let i of t) {
			let t = Number(i.level) || 1;
			a.set(i.key, t);
			let o = n.current.get(i.key);
			r.current && o !== void 0 && t > o && e.push({
				...i,
				level: t
			});
		}
		if (n.current = a, !r.current) {
			r.current = !0;
			return;
		}
		if (!e.length) return;
		let s = e.map((e) => ({
			...e,
			popupId: `${e.id}:${e.level}:${Date.now()}`
		}));
		o((e) => [...e, ...s].slice(-5));
		for (let e of s) {
			let t = setTimeout(() => {
				i.current.delete(t), o((t) => t.filter((t) => t.popupId !== e.popupId));
			}, Vn);
			i.current.add(t);
		}
	}, [t]), (0, _.useEffect)(() => () => {
		for (let e of i.current) clearTimeout(e);
		i.current.clear();
	}, []), /* @__PURE__ */ (0, P.jsx)("div", {
		className: "l4-level-popups",
		"aria-live": "polite",
		children: a.map((e) => /* @__PURE__ */ (0, P.jsxs)("div", {
			className: "l4-level-popup is-guild",
			children: [/* @__PURE__ */ (0, P.jsx)("span", {
				className: "l4-lp-glyph",
				children: /* @__PURE__ */ (0, P.jsx)(ve, {
					name: e.icon,
					size: 14,
					title: e.name
				})
			}), /* @__PURE__ */ (0, P.jsxs)("span", {
				className: "l4-lp-copy",
				children: [/* @__PURE__ */ (0, P.jsx)("b", { children: e.name }), /* @__PURE__ */ (0, P.jsxs)("span", { children: [
					"Level ",
					e.level,
					" · ",
					e.roleLabel || e.role
				] })]
			})]
		}, e.popupId))
	});
}
// factory/web/App.jsx
function Un({ store: e }) {
	let t = x(e, e.selectors.toast);
	return /* @__PURE__ */ (0, P.jsx)("div", {
		className: "toast" + (t.visible ? " show" : ""),
		id: "toast",
		role: "status",
		"aria-live": "polite",
		children: t.message
	});
}
function Wn({ store: e, stageBridge: t }) {
	let { activeRailTab: n, activeMonitorTab: r } = x(e, e.selectors.layout), i = x(e, (e) => ({
		openPings: e.status?.board?.pings || 0,
		jobsTotal: (e.status?.jobs || []).length,
		liveCount: (e.status?.runningJobs || []).length
	})), a = (0, _.useCallback)((e) => {
		let t = e || document.querySelector(".dock"), n = document.documentElement;
		if (!t || !n?.style?.setProperty) return;
		let r = t.getBoundingClientRect ? t.getBoundingClientRect() : null, i = Math.round(Number(t.offsetHeight) || Number(r?.height) || 0);
		i > 0 && n.style.setProperty("--dock-h", `${i}px`);
	}, []);
	return (0, _.useEffect)(() => {
		let t = (t) => {
			t.target.matches?.("input, textarea, select") || t.target?.isContentEditable ? t.key === "Escape" && !e.closeReleaseModal() && t.target.blur() : t.metaKey || t.ctrlKey || t.altKey || (t.key === "/" ? (t.preventDefault(), document.getElementById("task")?.focus()) : t.key === "c" ? (t.preventDefault(), e.setRailTab("chat"), requestAnimationFrame(() => document.getElementById("orch-chat-input")?.focus())) : t.key === "Escape" ? (e.closeDrawer(), e.closeReleaseModal()) : t.key === "r" ? e.refreshAll().catch(() => {}) : t.key === "p" ? document.getElementById("pause")?.click() : t.key === "1" ? (e.setStageView?.("swarm"), requestAnimationFrame(() => document.getElementById("p-net")?.scrollIntoView({ block: "start" }))) : t.key === "2" ? (e.setMonitorTab("ledger"), requestAnimationFrame(() => document.getElementById("p-ledger")?.scrollIntoView({ block: "start" }))) : t.key === "3" ? (e.setRailTab("mission"), requestAnimationFrame(() => document.getElementById("p-board")?.scrollIntoView({ block: "start" }))) : t.key === "4" ? (e.setMonitorTab("trace"), requestAnimationFrame(() => document.getElementById("p-trace")?.scrollIntoView({ block: "start" }))) : t.key === "5" && (e.setMonitorTab("routes"), requestAnimationFrame(() => document.getElementById("p-routes")?.scrollIntoView({ block: "start" }))));
		}, n = () => a();
		return document.addEventListener("keydown", t), window.addEventListener("resize", n), a(), () => {
			document.removeEventListener("keydown", t), window.removeEventListener("resize", n);
		};
	}, [e, a]), /* @__PURE__ */ (0, P.jsxs)("div", {
		id: "l4-root",
		children: [
			/* @__PURE__ */ (0, P.jsx)("a", {
				className: "skip",
				href: "#p-net",
				children: "zum Schwarm springen"
			}),
			/* @__PURE__ */ (0, P.jsx)(ge, { store: e }),
			/* @__PURE__ */ (0, P.jsxs)("main", { children: [
				/* @__PURE__ */ (0, P.jsx)(je, { store: e }),
				/* @__PURE__ */ (0, P.jsx)(Lt, {
					store: e,
					stageBridge: t
				}),
				/* @__PURE__ */ (0, P.jsxs)("div", {
					className: "workspace-rail",
					"aria-label": "Arbeitsbereich",
					children: [
						/* @__PURE__ */ (0, P.jsxs)("div", {
							className: "rail-nav",
							role: "tablist",
							"aria-label": "Ansichten",
							children: [
								/* @__PURE__ */ (0, P.jsx)("button", {
									type: "button",
									role: "tab",
									"aria-selected": n === "chat",
									className: "rail-tab" + (n === "chat" ? " on" : ""),
									onClick: () => e.setRailTab("chat"),
									children: "Büro"
								}),
								/* @__PURE__ */ (0, P.jsxs)("button", {
									type: "button",
									role: "tab",
									"aria-selected": n === "mission",
									className: "rail-tab" + (n === "mission" ? " on" : ""),
									onClick: () => e.setRailTab("mission"),
									children: ["Forum", i.openPings ? ` · ${i.openPings}` : ""]
								}),
								/* @__PURE__ */ (0, P.jsxs)("button", {
									type: "button",
									role: "tab",
									"aria-selected": n === "monitor",
									className: "rail-tab" + (n === "monitor" ? " on" : ""),
									onClick: () => e.setRailTab("monitor"),
									children: ["Verlauf", i.liveCount ? ` · ${i.liveCount}` : i.jobsTotal ? ` · ${i.jobsTotal}` : ""]
								})
							]
						}),
						n === "monitor" ? /* @__PURE__ */ (0, P.jsxs)("div", {
							className: "monitor-subnav",
							role: "tablist",
							"aria-label": "Monitor-Unteransichten",
							children: [
								/* @__PURE__ */ (0, P.jsx)("button", {
									type: "button",
									className: "monitor-subtab" + (r === "ledger" ? " on" : ""),
									onClick: () => e.setMonitorTab("ledger"),
									children: "Vorgänge"
								}),
								/* @__PURE__ */ (0, P.jsx)("button", {
									type: "button",
									className: "monitor-subtab" + (r === "trace" ? " on" : ""),
									onClick: () => e.setMonitorTab("trace"),
									children: "Strom"
								}),
								/* @__PURE__ */ (0, P.jsx)("button", {
									type: "button",
									className: "monitor-subtab" + (r === "routes" ? " on" : ""),
									onClick: () => e.setMonitorTab("routes"),
									children: "Schlüssel"
								}),
								/* @__PURE__ */ (0, P.jsx)("button", {
									type: "button",
									className: "monitor-subtab" + (r === "sessions" ? " on" : ""),
									onClick: () => e.setMonitorTab("sessions"),
									children: "Sessions"
								})
							]
						}) : null,
						/* @__PURE__ */ (0, P.jsx)("div", {
							className: "rail-pane rail-pane-full" + (n === "chat" ? "" : " is-hidden"),
							children: /* @__PURE__ */ (0, P.jsx)(Ht, { store: e })
						}),
						/* @__PURE__ */ (0, P.jsxs)("div", {
							className: "rail-pane rail-split" + (n === "mission" ? "" : " is-hidden"),
							children: [/* @__PURE__ */ (0, P.jsx)(Zt, { store: e }), /* @__PURE__ */ (0, P.jsx)(en, { store: e })]
						}),
						/* @__PURE__ */ (0, P.jsxs)("div", {
							className: "rail-pane rail-pane-full" + (n === "monitor" ? "" : " is-hidden"),
							children: [
								/* @__PURE__ */ (0, P.jsx)("div", {
									className: "monitor-pane" + (r === "ledger" ? "" : " is-hidden"),
									children: /* @__PURE__ */ (0, P.jsx)(Qt, { store: e })
								}),
								/* @__PURE__ */ (0, P.jsx)("div", {
									className: "monitor-pane" + (r === "trace" ? "" : " is-hidden"),
									children: /* @__PURE__ */ (0, P.jsx)(rn, {
										store: e,
										stageBridge: t
									})
								}),
								/* @__PURE__ */ (0, P.jsx)("div", {
									className: "monitor-pane" + (r === "routes" ? "" : " is-hidden"),
									children: /* @__PURE__ */ (0, P.jsx)(sn, { store: e })
								}),
								/* @__PURE__ */ (0, P.jsx)("div", {
									className: "monitor-pane" + (r === "sessions" ? "" : " is-hidden"),
									children: /* @__PURE__ */ (0, P.jsx)(z, { store: e })
								})
							]
						})
					]
				})
			] }),
			/* @__PURE__ */ (0, P.jsx)(cn, {
				store: e,
				onDockMeasure: a
			}),
			/* @__PURE__ */ (0, P.jsx)(In, {
				store: e,
				stageBridge: t
			}),
			/* @__PURE__ */ (0, P.jsx)(Rn, { store: e }),
			/* @__PURE__ */ (0, P.jsx)(Bn, { store: e }),
			/* @__PURE__ */ (0, P.jsx)(Hn, { store: e }),
			/* @__PURE__ */ (0, P.jsx)(Un, { store: e })
		]
	});
}
// factory/web/main.jsx
var Gn = null;
function Kn(e, { store: t, stageBridge: n }) {
	if (!e) throw Error("Mount-Container fehlt");
	if (Gn) try {
		Gn.unmount();
	} catch {}
	return e.innerHTML = "", Gn = (0, v.createRoot)(e), Gn.render(/* @__PURE__ */ (0, P.jsx)(Wn, {
		store: t,
		stageBridge: n
	})), { unmount: () => {
		try {
			Gn?.unmount();
		} catch {}
		Gn = null;
	} };
}
export { Wn as App, Kn as mountL4App };
