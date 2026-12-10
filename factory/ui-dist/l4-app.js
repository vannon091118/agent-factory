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
	var j = /\/+/g;
	function M(e, t) {
		return typeof e == "object" && e && e.key != null ? A("" + e.key) : t.toString(36);
	}
	function ee(e) {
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
	function N(e, r, i, a, o) {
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
				case d: return c = e._init, N(c(e._payload), r, i, a, o);
			}
		}
		if (c) return o = o(e), c = a === "" ? "." + M(e, 0) : a, C(o) ? (i = "", c != null && (i = c.replace(j, "$&/") + "/"), N(o, r, i, "", function(e) {
			return e;
		})) : o != null && (k(o) && (o = O(o, i + (o.key == null || e && e.key === o.key ? "" : ("" + o.key).replace(j, "$&/") + "/") + c)), r.push(o)), 1;
		c = 0;
		var l = a === "" ? "." : a + ":";
		if (C(e)) for (var u = 0; u < e.length; u++) a = e[u], s = l + M(a, u), c += N(a, r, i, s, o);
		else if (u = h(e), typeof u == "function") for (e = u.call(e), u = 0; !(a = e.next()).done;) a = a.value, s = l + M(a, u++), c += N(a, r, i, s, o);
		else if (s === "object") {
			if (typeof e.then == "function") return N(ee(e), r, i, a, o);
			throw r = String(e), Error("Objects are not valid as a React child (found: " + (r === "[object Object]" ? "object with keys {" + Object.keys(e).join(", ") + "}" : r) + "). If you meant to render a collection of children, use an array instead.");
		}
		return c;
	}
	function P(e, t, n) {
		if (e == null) return e;
		var r = [], i = 0;
		return N(e, r, "", "", function(e) {
			return t.call(n, e, i++);
		}), r;
	}
	function te(e) {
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
	var ne = typeof reportError == "function" ? reportError : function(e) {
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
	function re(e) {
		var t = T.T, n = {};
		n.types = t === null ? null : t.types, T.T = n;
		try {
			var r = e(), i = T.S;
			i !== null && i(n, r), typeof r == "object" && r && typeof r.then == "function" && r.then(w, ne);
		} catch (e) {
			ne(e);
		} finally {
			t !== null && n.types !== null && (t.types = n.types), T.T = t;
		}
	}
	function F(e) {
		var t = T.T;
		if (t !== null) {
			var n = t.types;
			n === null ? t.types = [e] : n.indexOf(e) === -1 && n.push(e);
		} else re(F.bind(null, e));
	}
	var ie = {
		map: P,
		forEach: function(e, t, n) {
			P(e, function() {
				t.apply(this, arguments);
			}, n);
		},
		count: function(e) {
			var t = 0;
			return P(e, function() {
				t++;
			}), t;
		},
		toArray: function(e) {
			return P(e, function(e) {
				return e;
			}) || [];
		},
		only: function(e) {
			if (!k(e)) throw Error("React.Children.only expected to receive a single React element child.");
			return e;
		}
	};
	e.Activity = f, e.Children = ie, e.Component = y, e.Fragment = r, e.Profiler = a, e.PureComponent = x, e.StrictMode = i, e.Suspense = l, e.ViewTransition = p, e.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE = T, e.__COMPILER_RUNTIME = {
		__proto__: null,
		c: function(e) {
			return T.H.useMemoCache(e);
		}
	}, e.addTransitionType = F, e.cache = function(e) {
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
			_init: te
		};
	}, e.memo = function(e, t) {
		return {
			$$typeof: u,
			type: e,
			compare: t === void 0 ? null : t
		};
	}, e.startTransition = re, e.unstable_useCacheRefresh = function() {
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
				t !== null && j(x, t.startTime - e);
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
								u !== null && j(x, u.startTime - t), i = !1;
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
	function j(t, n) {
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
		}, a > o ? (r.sortIndex = a, t(l, r), n(c) === null && r === n(l) && (h ? (v(C), C = -1) : h = !0, j(x, a - o))) : (r.sortIndex = s, t(c, r), m || p || (m = !0, S || (S = !0, O()))), r;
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
	var D = Object.assign, O = Symbol.for("react.element"), k = Symbol.for("react.transitional.element"), A = Symbol.for("react.portal"), j = Symbol.for("react.fragment"), M = Symbol.for("react.strict_mode"), ee = Symbol.for("react.profiler"), N = Symbol.for("react.consumer"), P = Symbol.for("react.context"), te = Symbol.for("react.forward_ref"), ne = Symbol.for("react.suspense"), re = Symbol.for("react.suspense_list"), F = Symbol.for("react.memo"), ie = Symbol.for("react.lazy"), ae = Symbol.for("react.activity"), oe = Symbol.for("react.legacy_hidden"), se = Symbol.for("react.memo_cache_sentinel"), ce = Symbol.for("react.view_transition"), le = Symbol.for("react.recoverable"), ue = Symbol.iterator;
	function de(e) {
		return typeof e != "object" || !e ? null : (e = ue && e[ue] || e["@@iterator"], typeof e == "function" ? e : null);
	}
	var fe = Symbol.for("react.client.reference");
	function pe(e) {
		if (e == null) return null;
		if (typeof e == "function") return e.$$typeof === fe ? null : e.displayName || e.name || null;
		if (typeof e == "string") return e;
		switch (e) {
			case j: return "Fragment";
			case ee: return "Profiler";
			case M: return "StrictMode";
			case ne: return "Suspense";
			case re: return "SuspenseList";
			case ae: return "Activity";
			case ce: return "ViewTransition";
		}
		if (typeof e == "object") switch (e.$$typeof) {
			case A: return "Portal";
			case P: return e.displayName || "Context";
			case N: return (e._context.displayName || "Context") + ".Consumer";
			case te:
				var t = e.render;
				return e = e.displayName, e ||= (e = t.displayName || t.name || "", e === "" ? "ForwardRef" : "ForwardRef(" + e + ")"), e;
			case F: return t = e.displayName || null, t === null ? pe(e.type) || "Memo" : t;
			case ie:
				t = e._payload, e = e._init;
				try {
					return pe(e(t));
				} catch {}
		}
		return null;
	}
	var me = Array.isArray, I = n.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE, L = r.__DOM_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE, he = {
		pending: !1,
		data: null,
		method: null,
		action: null
	}, ge = [], _e = -1;
	function R(e) {
		return { current: e };
	}
	function z(e) {
		0 > _e || (e.current = ge[_e], ge[_e] = null, _e--);
	}
	function B(e, t) {
		_e++, ge[_e] = e.current, e.current = t;
	}
	var ve = R(null), ye = R(null), be = R(null), xe = R(null);
	function Se(e, t) {
		switch (B(be, t), B(ye, e), B(ve, null), t.nodeType) {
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
		z(ve), B(ve, e);
	}
	function Ce() {
		z(ve), z(ye), z(be);
	}
	function we(e) {
		var t = e.memoizedState;
		t !== null && (sh._currentValue = t.memoizedState, B(xe, e)), t = ve.current;
		var n = dp(t, e.type);
		t !== n && (B(ye, e), B(ve, n));
	}
	function Te(e) {
		ye.current === e && (z(ve), z(ye)), xe.current === e && (z(xe), sh._currentValue = he);
	}
	var Ee, De;
	function Oe(e) {
		if (Ee === void 0) try {
			throw Error();
		} catch (e) {
			var t = e.stack.trim().match(/\n( *(at )?)/);
			Ee = t && t[1] || "", De = -1 < e.stack.indexOf("\n    at") ? " (<anonymous>)" : -1 < e.stack.indexOf("@") ? "@unknown:0:0" : "";
		}
		return "\n" + Ee + e + De;
	}
	var ke = !1;
	function Ae(e, t) {
		if (!e || ke) return "";
		ke = !0;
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
			ke = !1, Error.prepareStackTrace = n;
		}
		return (n = e ? e.displayName || e.name : "") ? Oe(n) : "";
	}
	function je(e, t) {
		switch (e.tag) {
			case 26:
			case 27:
			case 5: return Oe(e.type);
			case 16: return Oe("Lazy");
			case 13: return e.child !== t && t !== null ? Oe("Suspense Fallback") : Oe("Suspense");
			case 19: return Oe("SuspenseList");
			case 0:
			case 15: return Ae(e.type, !1);
			case 11: return Ae(e.type.render, !1);
			case 1: return Ae(e.type, !0);
			case 31: return Oe("Activity");
			case 30: return Oe("ViewTransition");
			default: return "";
		}
	}
	function Me(e) {
		try {
			var t = "", n = null;
			do
				t += je(e, n), n = e, e = e.return;
			while (e);
			return t;
		} catch (e) {
			return "\nError generating stack: " + e.message + "\n" + e.stack;
		}
	}
	var Ne = Object.prototype.hasOwnProperty, Pe = t.unstable_scheduleCallback, Fe = t.unstable_cancelCallback, V = t.unstable_shouldYield, Ie = t.unstable_requestPaint, Le = t.unstable_now, Re = t.unstable_getCurrentPriorityLevel, ze = t.unstable_ImmediatePriority, Be = t.unstable_UserBlockingPriority, Ve = t.unstable_NormalPriority, He = t.unstable_LowPriority, Ue = t.unstable_IdlePriority, We = t.log, Ge = t.unstable_setDisableYieldValue, Ke = null, qe = null;
	function H(e) {
		if (typeof We == "function" && Ge(e), qe && typeof qe.setStrictMode == "function") try {
			qe.setStrictMode(Ke, e);
		} catch {}
	}
	var Je = Math.clz32 ? Math.clz32 : Ze, Ye = Math.log, Xe = Math.LN2;
	function Ze(e) {
		return e >>>= 0, e === 0 ? 32 : 31 - (Ye(e) / Xe | 0) | 0;
	}
	var Qe = 256, $e = 262144, et = 4194304;
	function tt(e) {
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
	function nt(e, t, n) {
		var r = e.pendingLanes;
		if (r === 0) return 0;
		var i = 0, a = e.suspendedLanes, o = e.pingedLanes;
		e = e.warmLanes;
		var s = r & 0x7ffffff;
		return s === 0 ? (s = r & ~a, s === 0 ? o === 0 ? n || (n = r & ~e, n !== 0 && (i = tt(n))) : i = tt(o) : i = tt(s)) : (r = s & ~a, r === 0 ? (o &= s, o === 0 ? n || (n = s & ~e, n !== 0 && (i = tt(n))) : i = tt(o)) : i = tt(r)), i === 0 ? 0 : t !== 0 && t !== i && (t & a) === 0 && (a = i & -i, n = t & -t, a >= n || a === 32 && n & 4194048) ? t : i;
	}
	function rt(e, t) {
		return (e.pendingLanes & ~(e.suspendedLanes & ~e.pingedLanes) & t) === 0;
	}
	function it(e, t) {
		t & 8 && (t |= t & 32);
		var n = e.entangledLanes;
		if (n !== 0) for (e = e.entanglements, n &= t; 0 < n;) {
			var r = 31 - Je(n), i = 1 << r;
			t |= e[r], n &= ~i;
		}
		return t;
	}
	function at(e, t) {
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
	function ot() {
		var e = et;
		return et <<= 1, !(et & 62914560) && (et = 4194304), e;
	}
	function st(e) {
		for (var t = [], n = 0; 31 > n; n++) t.push(e);
		return t;
	}
	function ct(e, t) {
		e.pendingLanes |= t, t !== 268435456 && (e.suspendedLanes = 0, e.pingedLanes = 0, e.warmLanes = 0);
	}
	function lt(e, t, n, r, i, a) {
		var o = e.pendingLanes;
		e.pendingLanes = n, e.suspendedLanes = 0, e.pingedLanes = 0, e.warmLanes = 0, e.expiredLanes &= n, e.entangledLanes &= n, e.errorRecoveryDisabledLanes &= n, e.shellSuspendCounter = 0;
		var s = e.entanglements, c = e.expirationTimes, l = e.hiddenUpdates;
		for (n = o & ~n; 0 < n;) {
			var u = 31 - Je(n), d = 1 << u;
			s[u] = 0, c[u] = -1;
			var f = l[u];
			if (f !== null) for (l[u] = null, u = 0; u < f.length; u++) {
				var p = f[u];
				p !== null && (p.lane &= -536870913);
			}
			n &= ~d;
		}
		r !== 0 && ut(e, r, 0), a !== 0 && i === 0 && e.tag !== 0 && (e.suspendedLanes |= a & ~(o & ~t));
	}
	function ut(e, t, n) {
		e.pendingLanes |= t, e.suspendedLanes &= ~t;
		var r = 31 - Je(t);
		e.entangledLanes |= t, e.entanglements[r] = e.entanglements[r] | 0x40000000 | n & 261930;
	}
	function dt(e, t) {
		var n = e.entangledLanes |= t;
		for (e = e.entanglements; n;) {
			var r = 31 - Je(n), i = 1 << r;
			i & t | e[r] & t && (e[r] |= t), n &= ~i;
		}
	}
	function ft(e, t) {
		var n = t & -t;
		return n = n & 42 ? 1 : pt(n), (n & (e.suspendedLanes | t)) === 0 ? n : 0;
	}
	function pt(e) {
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
	function mt(e) {
		return e &= -e, 2 < e ? 8 < e ? e & 0x7ffffff ? 32 : 268435456 : 8 : 2;
	}
	function ht() {
		var e = L.p;
		return e === 0 ? (e = window.event, e === void 0 ? 32 : Ch(e.type)) : e;
	}
	function gt(e, t) {
		var n = L.p;
		try {
			return L.p = e, t();
		} finally {
			L.p = n;
		}
	}
	var _t = Math.random().toString(36).slice(2), vt = "__reactFiber$" + _t, yt = "__reactProps$" + _t, bt = "__reactContainer$" + _t, xt = "__reactEvents$" + _t, St = "__reactListeners$" + _t, Ct = "__reactHandles$" + _t, wt = "__reactResources$" + _t, Tt = "__reactMarker$" + _t, Et = "__reactLoad$" + _t;
	function Dt(e) {
		delete e[vt], delete e[yt], delete e[St], delete e[Ct];
	}
	function Ot(e) {
		var t;
		if (t = e[vt]) return t;
		for (var n = e.parentNode; n;) {
			if (t = n[bt] || n[vt]) {
				if (n = t.alternate, t.child !== null || n !== null && n.child !== null) for (e = fm(e); e !== null;) {
					if (n = e[vt]) return n;
					e = fm(e);
				}
				return t;
			}
			e = n, n = e.parentNode;
		}
		return null;
	}
	function kt(e) {
		if (e = e[vt] || e[bt]) {
			var t = e.tag;
			if (t === 5 || t === 6 || t === 13 || t === 31 || t === 26 || t === 27 || t === 3) return e;
		}
		return null;
	}
	function At(e) {
		var t = e.tag;
		if (t === 5 || t === 26 || t === 27 || t === 6) return e.stateNode;
		throw Error(i(33));
	}
	function jt(e) {
		var t = e[wt];
		return t ||= e[wt] = {
			hoistableStyles: /* @__PURE__ */ new Map(),
			hoistableScripts: /* @__PURE__ */ new Map()
		}, t;
	}
	function Mt(e) {
		e[Tt] = !0;
	}
	function Nt(e) {
		e[Et] = void 0;
	}
	var Pt = /* @__PURE__ */ new Set(), Ft = {};
	function It(e, t) {
		Lt(e, t), Lt(e + "Capture", t);
	}
	function Lt(e, t) {
		for (Ft[e] = t, e = 0; e < t.length; e++) Pt.add(t[e]);
	}
	var Rt = RegExp("^[:A-Z_a-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD][:A-Z_a-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u02FF\\u0370-\\u037D\\u037F-\\u1FFF\\u200C-\\u200D\\u2070-\\u218F\\u2C00-\\u2FEF\\u3001-\\uD7FF\\uF900-\\uFDCF\\uFDF0-\\uFFFD\\-.0-9\\u00B7\\u0300-\\u036F\\u203F-\\u2040]*$"), zt = {}, Bt = {};
	function Vt(e) {
		return Ne.call(Bt, e) ? !0 : Ne.call(zt, e) ? !1 : Rt.test(e) ? Bt[e] = !0 : (zt[e] = !0, !1);
	}
	var U = !1;
	function Ht() {
		var e = U;
		return U = !1, e;
	}
	function Ut(e, t, n) {
		if (Vt(t)) {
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
	function Wt(e, t, n) {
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
	function Gt(e, t, n, r) {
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
	function Kt(e) {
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
	function qt(e) {
		var t = e.type;
		return (e = e.nodeName) && e.toLowerCase() === "input" && (t === "checkbox" || t === "radio");
	}
	function Jt(e, t, n) {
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
	function Yt(e) {
		if (!e._valueTracker) {
			var t = qt(e) ? "checked" : "value";
			e._valueTracker = Jt(e, t, "" + e[t]);
		}
	}
	function Xt(e) {
		if (!e) return !1;
		var t = e._valueTracker;
		if (!t) return !0;
		var n = t.getValue(), r = "";
		return e && (r = qt(e) ? e.checked ? "true" : "false" : e.value), e = r, e !== n && (t.setValue(e), !0);
	}
	var Zt = /[\n"\\]/g;
	function Qt(e) {
		return e.replace(Zt, function(e) {
			return "\\" + e.charCodeAt(0).toString(16) + " ";
		});
	}
	function $t(e, t, n, r, i, a, o, s) {
		e.name = "", o != null && typeof o != "function" && typeof o != "symbol" && typeof o != "boolean" ? e.type = o : e.removeAttribute("type"), t == null ? o !== "submit" && o !== "reset" || e.removeAttribute("value") : o === "number" ? (t === 0 && e.value === "" || e.value != t) && (e.value = "" + Kt(t)) : e.value !== "" + Kt(t) && (e.value = "" + Kt(t)), t == null ? n == null ? r != null && e.removeAttribute("value") : tn(e, Kt(n)) : o === "number" && e.value == t ? tn(e, Kt(e.value)) : tn(e, Kt(t)), i == null && a != null && (e.defaultChecked = !!a), i != null && (e.checked = i && typeof i != "function" && typeof i != "symbol"), s != null && typeof s != "function" && typeof s != "symbol" && typeof s != "boolean" ? e.name = "" + Kt(s) : e.removeAttribute("name");
	}
	function en(e, t, n, r, i, a, o, s) {
		if (a != null && typeof a != "function" && typeof a != "symbol" && typeof a != "boolean" && (e.type = a), t != null || n != null) {
			if (!(a !== "submit" && a !== "reset" || t != null)) {
				Yt(e);
				return;
			}
			n = n == null ? "" : "" + Kt(n), t = t == null ? n : "" + Kt(t), s || t === e.value || (e.value = t), e.defaultValue = t;
		}
		r ??= i, r = typeof r != "function" && typeof r != "symbol" && !!r, e.checked = s ? e.checked : !!r, e.defaultChecked = !!r, o != null && typeof o != "function" && typeof o != "symbol" && typeof o != "boolean" && (e.name = o), Yt(e);
	}
	function tn(e, t) {
		e.defaultValue !== "" + t && (e.defaultValue = "" + t);
	}
	function nn(e, t, n, r) {
		if (e = e.options, t) {
			t = {};
			for (var i = 0; i < n.length; i++) t["$" + n[i]] = !0;
			for (n = 0; n < e.length; n++) i = t.hasOwnProperty("$" + e[n].value), e[n].selected !== i && (e[n].selected = i), i && r && (e[n].defaultSelected = !0);
		} else {
			for (n = "" + Kt(n), t = null, i = 0; i < e.length; i++) {
				if (e[i].value === n) {
					e[i].selected = !0, r && (e[i].defaultSelected = !0);
					return;
				}
				t !== null || e[i].disabled || (t = e[i]);
			}
			t !== null && (t.selected = !0);
		}
	}
	function rn(e, t, n) {
		t != null && (t = "" + Kt(t), t !== e.value && (e.value = t), n == null) ? e.defaultValue !== t && (e.defaultValue = t) : e.defaultValue = n == null ? "" : "" + Kt(n);
	}
	function an(e, t, n, r) {
		if (t == null) {
			if (r != null) {
				if (n != null) throw Error(i(92));
				if (me(r)) {
					if (1 < r.length) throw Error(i(93));
					r = r[0];
				}
				n = r;
			}
			n ??= "", t = n;
		}
		n = Kt(t), e.defaultValue = n, r = e.textContent, r === n && r !== "" && r !== null && (e.value = r), Yt(e);
	}
	function on(e, t) {
		if (t) {
			var n = e.firstChild;
			if (n && n === e.lastChild && n.nodeType === 3) {
				n.nodeValue = t;
				return;
			}
		}
		e.textContent = t;
	}
	var sn = new Set("animationIterationCount aspectRatio borderImageOutset borderImageSlice borderImageWidth boxFlex boxFlexGroup boxOrdinalGroup columnCount columns flex flexGrow flexPositive flexShrink flexNegative flexOrder gridArea gridRow gridRowEnd gridRowSpan gridRowStart gridColumn gridColumnEnd gridColumnSpan gridColumnStart fontWeight lineClamp lineHeight opacity order orphans scale tabSize widows zIndex zoom fillOpacity floodOpacity stopOpacity strokeDasharray strokeDashoffset strokeMiterlimit strokeOpacity strokeWidth MozAnimationIterationCount MozBoxFlex MozBoxFlexGroup MozLineClamp msAnimationIterationCount msFlex msZoom msFlexGrow msFlexNegative msFlexOrder msFlexPositive msFlexShrink msGridColumn msGridColumnSpan msGridRow msGridRowSpan WebkitAnimationIterationCount WebkitBoxFlex WebKitBoxFlexGroup WebkitBoxOrdinalGroup WebkitColumnCount WebkitColumns WebkitFlex WebkitFlexGrow WebkitFlexPositive WebkitFlexShrink WebkitLineClamp".split(" "));
	function cn(e, t, n) {
		var r = t.indexOf("--") === 0;
		n == null || typeof n == "boolean" || n === "" ? r ? e.setProperty(t, "") : t === "float" ? e.cssFloat = "" : e[t] = "" : r ? e.setProperty(t, n) : typeof n != "number" || n === 0 || sn.has(t) ? t === "float" ? e.cssFloat = n : e[t] = ("" + n).trim() : e[t] = n + "px";
	}
	function ln(e, t, n) {
		if (t != null && typeof t != "object") throw Error(i(62));
		if (e = e.style, n != null) {
			for (var r in n) !n.hasOwnProperty(r) || t != null && t.hasOwnProperty(r) || (r.indexOf("--") === 0 ? e.setProperty(r, "") : r === "float" ? e.cssFloat = "" : e[r] = "", U = !0);
			for (var a in t) r = t[a], t.hasOwnProperty(a) && n[a] !== r && (cn(e, a, r), U = !0);
		} else for (var o in t) t.hasOwnProperty(o) && cn(e, o, t[o]);
	}
	function un(e) {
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
	var dn = /* @__PURE__ */ new Map([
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
	]), fn = /^[\u0000-\u001F ]*j[\r\n\t]*a[\r\n\t]*v[\r\n\t]*a[\r\n\t]*s[\r\n\t]*c[\r\n\t]*r[\r\n\t]*i[\r\n\t]*p[\r\n\t]*t[\r\n\t]*:/i;
	function pn(e) {
		return fn.test("" + e) ? "javascript:throw new Error('React has blocked a javascript: URL as a security precaution.')" : e;
	}
	function mn() {}
	var hn = null;
	function gn(e) {
		return e = e.target || e.srcElement || window, e.correspondingUseElement && (e = e.correspondingUseElement), e.nodeType === 3 ? e.parentNode : e;
	}
	var _n = null, vn = null;
	function yn(e) {
		var t = kt(e);
		if (t && (e = t.stateNode)) {
			var n = e[yt] || null;
			switch (e = t.stateNode, t.type) {
				case "input":
					if ($t(e, n.value, n.defaultValue, n.defaultValue, n.checked, n.defaultChecked, n.type, n.name), t = n.name, n.type === "radio" && t != null) {
						for (n = e; n.parentNode;) n = n.parentNode;
						for (n = n.querySelectorAll("input[name=\"" + Qt("" + t) + "\"][type=\"radio\"]"), t = 0; t < n.length; t++) {
							var r = n[t];
							if (r !== e && r.form === e.form) {
								var a = r[yt] || null;
								if (!a) throw Error(i(90));
								$t(r, a.value, a.defaultValue, a.defaultValue, a.checked, a.defaultChecked, a.type, a.name);
							}
						}
						for (t = 0; t < n.length; t++) r = n[t], r.form === e.form && Xt(r);
					}
					break;
				case "textarea":
					rn(e, n.value, n.defaultValue);
					break;
				case "select": t = n.value, t != null && nn(e, !!n.multiple, t, !1);
			}
		}
	}
	var bn = !1;
	function xn(e, t, n) {
		if (bn) return e(t, n);
		bn = !0;
		try {
			return e(t);
		} finally {
			if (bn = !1, (_n !== null || vn !== null) && (zd(), _n && (t = _n, e = vn, vn = _n = null, yn(t), e))) for (t = 0; t < e.length; t++) yn(e[t]);
		}
	}
	function Sn(e, t) {
		var n = e.stateNode;
		if (n === null) return null;
		var r = n[yt] || null;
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
	var Cn = typeof window < "u" && window.document !== void 0 && window.document.createElement !== void 0, wn = !1;
	if (Cn) try {
		var Tn = {};
		Object.defineProperty(Tn, "passive", { get: function() {
			wn = !0;
		} }), window.addEventListener("test", Tn, Tn), window.removeEventListener("test", Tn, Tn);
	} catch {
		wn = !1;
	}
	var En = null, Dn = null, On = null;
	function kn() {
		if (On) return On;
		var e, t = Dn, n = t.length, r, i = "value" in En ? En.value : En.textContent, a = i.length;
		for (e = 0; e < n && t[e] === i[e]; e++);
		var o = n - e;
		for (r = 1; r <= o && t[n - r] === i[a - r]; r++);
		return On = i.slice(e, 1 < r ? 1 - r : void 0);
	}
	function An(e) {
		var t = e.keyCode;
		return "charCode" in e ? (e = e.charCode, e === 0 && t === 13 && (e = 13)) : e = t, e === 10 && (e = 13), 32 <= e || e === 13 ? e : 0;
	}
	function jn() {
		return !0;
	}
	function Mn() {
		return !1;
	}
	function Nn(e) {
		function t(t, n, r, i, a) {
			for (var o in this._reactName = t, this._targetInst = r, this.type = n, this.nativeEvent = i, this.target = a, this.currentTarget = null, e) e.hasOwnProperty(o) && (t = e[o], this[o] = t ? t(i) : i[o]);
			return this.isDefaultPrevented = (i.defaultPrevented == null ? !1 === i.returnValue : i.defaultPrevented) ? jn : Mn, this.isPropagationStopped = Mn, this;
		}
		return D(t.prototype, {
			preventDefault: function() {
				this.defaultPrevented = !0;
				var e = this.nativeEvent;
				e && (e.preventDefault ? e.preventDefault() : typeof e.returnValue != "unknown" && (e.returnValue = !1), this.isDefaultPrevented = jn);
			},
			stopPropagation: function() {
				var e = this.nativeEvent;
				e && (e.stopPropagation ? e.stopPropagation() : typeof e.cancelBubble != "unknown" && (e.cancelBubble = !0), this.isPropagationStopped = jn);
			},
			persist: function() {},
			isPersistent: jn
		}), t;
	}
	var Pn = {
		eventPhase: 0,
		bubbles: 0,
		cancelable: 0,
		timeStamp: function(e) {
			return e.timeStamp || Date.now();
		},
		defaultPrevented: 0,
		isTrusted: 0
	}, Fn = Nn(Pn), In = D({}, Pn, {
		view: 0,
		detail: 0
	}), Ln = Nn(In), Rn, zn, Bn, Vn = D({}, In, {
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
		getModifierState: Qn,
		button: 0,
		buttons: 0,
		relatedTarget: function(e) {
			return e.relatedTarget === void 0 ? e.fromElement === e.srcElement ? e.toElement : e.fromElement : e.relatedTarget;
		},
		movementX: function(e) {
			return "movementX" in e ? e.movementX : (e !== Bn && (Bn && e.type === "mousemove" ? (Rn = e.screenX - Bn.screenX, zn = e.screenY - Bn.screenY) : zn = Rn = 0, Bn = e), Rn);
		},
		movementY: function(e) {
			return "movementY" in e ? e.movementY : zn;
		}
	}), Hn = Nn(Vn), Un = Nn(D({}, Vn, { dataTransfer: 0 })), Wn = Nn(D({}, In, { relatedTarget: 0 })), Gn = Nn(D({}, Pn, {
		animationName: 0,
		elapsedTime: 0,
		pseudoElement: 0
	})), Kn = Nn(D({}, Pn, { clipboardData: function(e) {
		return "clipboardData" in e ? e.clipboardData : window.clipboardData;
	} })), qn = Nn(D({}, Pn, { data: 0 })), Jn = {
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
	}, Yn = {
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
	}, Xn = {
		Alt: "altKey",
		Control: "ctrlKey",
		Meta: "metaKey",
		Shift: "shiftKey"
	};
	function Zn(e) {
		var t = this.nativeEvent;
		return t.getModifierState ? t.getModifierState(e) : (e = Xn[e]) ? !!t[e] : !1;
	}
	function Qn() {
		return Zn;
	}
	var $n = Nn(D({}, In, {
		key: function(e) {
			if (e.key) {
				var t = Jn[e.key] || e.key;
				if (t !== "Unidentified") return t;
			}
			return e.type === "keypress" ? (e = An(e), e === 13 ? "Enter" : String.fromCharCode(e)) : e.type === "keydown" || e.type === "keyup" ? Yn[e.keyCode] || "Unidentified" : "";
		},
		code: 0,
		location: 0,
		ctrlKey: 0,
		shiftKey: 0,
		altKey: 0,
		metaKey: 0,
		repeat: 0,
		locale: 0,
		getModifierState: Qn,
		charCode: function(e) {
			return e.type === "keypress" ? An(e) : 0;
		},
		keyCode: function(e) {
			return e.type === "keydown" || e.type === "keyup" ? e.keyCode : 0;
		},
		which: function(e) {
			return e.type === "keypress" ? An(e) : e.type === "keydown" || e.type === "keyup" ? e.keyCode : 0;
		}
	})), er = Nn(D({}, Vn, {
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
	})), tr = Nn(D({}, Pn, { submitter: 0 })), nr = Nn(D({}, In, {
		touches: 0,
		targetTouches: 0,
		changedTouches: 0,
		altKey: 0,
		metaKey: 0,
		ctrlKey: 0,
		shiftKey: 0,
		getModifierState: Qn
	})), rr = Nn(D({}, Pn, {
		propertyName: 0,
		elapsedTime: 0,
		pseudoElement: 0
	})), ir = Nn(D({}, Vn, {
		deltaX: function(e) {
			return "deltaX" in e ? e.deltaX : "wheelDeltaX" in e ? -e.wheelDeltaX : 0;
		},
		deltaY: function(e) {
			return "deltaY" in e ? e.deltaY : "wheelDeltaY" in e ? -e.wheelDeltaY : "wheelDelta" in e ? -e.wheelDelta : 0;
		},
		deltaZ: 0,
		deltaMode: 0
	})), ar = Nn(D({}, Pn, {
		newState: 0,
		oldState: 0,
		source: 0
	})), or = [
		9,
		13,
		27,
		32
	], sr = Cn && "CompositionEvent" in window, cr = null;
	Cn && "documentMode" in document && (cr = document.documentMode);
	var lr = Cn && "TextEvent" in window && !cr, ur = Cn && (!sr || cr && 8 < cr && 11 >= cr), dr = " ", fr = !1;
	function pr(e, t) {
		switch (e) {
			case "keyup": return or.indexOf(t.keyCode) !== -1;
			case "keydown": return t.keyCode !== 229;
			case "keypress":
			case "mousedown":
			case "focusout": return !0;
			default: return !1;
		}
	}
	function mr(e) {
		return e = e.detail, typeof e == "object" && "data" in e ? e.data : null;
	}
	var hr = !1;
	function gr(e, t) {
		switch (e) {
			case "compositionend": return mr(t);
			case "keypress": return t.which === 32 ? (fr = !0, dr) : null;
			case "textInput": return e = t.data, e === dr && fr ? null : e;
			default: return null;
		}
	}
	function _r(e, t) {
		if (hr) return e === "compositionend" || !sr && pr(e, t) ? (e = kn(), On = Dn = En = null, hr = !1, e) : null;
		switch (e) {
			case "paste": return null;
			case "keypress":
				if (!(t.ctrlKey || t.altKey || t.metaKey) || t.ctrlKey && t.altKey) {
					if (t.char && 1 < t.char.length) return t.char;
					if (t.which) return String.fromCharCode(t.which);
				}
				return null;
			case "compositionend": return ur && t.locale !== "ko" ? null : t.data;
			default: return null;
		}
	}
	var vr = {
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
	function yr(e) {
		var t = e && e.nodeName && e.nodeName.toLowerCase();
		return t === "input" ? !!vr[e.type] : t === "textarea";
	}
	function br(e, t, n, r) {
		_n ? vn ? vn.push(r) : vn = [r] : _n = r, t = Jf(t, "onChange"), 0 < t.length && (n = new Fn("onChange", "change", null, n, r), e.push({
			event: n,
			listeners: t
		}));
	}
	var xr = null, Sr = null;
	function Cr(e) {
		Vf(e, 0);
	}
	function wr(e) {
		if (Xt(At(e))) return e;
	}
	function Tr(e, t) {
		if (e === "change") return t;
	}
	var Er = !1;
	if (Cn) {
		var Dr;
		if (Cn) {
			var Or = "oninput" in document;
			if (!Or) {
				var kr = document.createElement("div");
				kr.setAttribute("oninput", "return;"), Or = typeof kr.oninput == "function";
			}
			Dr = Or;
		} else Dr = !1;
		Er = Dr && (!document.documentMode || 9 < document.documentMode);
	}
	function Ar() {
		xr && (xr.detachEvent("onpropertychange", jr), Sr = xr = null);
	}
	function jr(e) {
		if (e.propertyName === "value" && wr(Sr)) {
			var t = [];
			br(t, Sr, e, gn(e)), xn(Cr, t);
		}
	}
	function Mr(e, t, n) {
		e === "focusin" ? (Ar(), xr = t, Sr = n, xr.attachEvent("onpropertychange", jr)) : e === "focusout" && Ar();
	}
	function Nr(e) {
		if (e === "selectionchange" || e === "keyup" || e === "keydown") return wr(Sr);
	}
	function Pr(e, t) {
		if (e === "click") return wr(t);
	}
	function Fr(e, t) {
		if (e === "input" || e === "change") return wr(t);
	}
	function Ir(e, t) {
		return e === t && (e !== 0 || 1 / e == 1 / t) || e !== e && t !== t;
	}
	var Lr = typeof Object.is == "function" ? Object.is : Ir;
	function Rr(e, t) {
		if (Lr(e, t)) return !0;
		if (typeof e != "object" || !e || typeof t != "object" || !t) return !1;
		var n = Object.keys(e), r = Object.keys(t);
		if (n.length !== r.length) return !1;
		for (r = 0; r < n.length; r++) {
			var i = n[r];
			if (!Ne.call(t, i) || !Lr(e[i], t[i])) return !1;
		}
		return !0;
	}
	function zr(e) {
		if (e ||= typeof document < "u" ? document : void 0, e === void 0) return null;
		try {
			return e.activeElement || e.body;
		} catch {
			return e.body;
		}
	}
	function Br(e) {
		for (; e && e.firstChild;) e = e.firstChild;
		return e;
	}
	function Vr(e, t) {
		var n = Br(e);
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
			n = Br(n);
		}
	}
	function Hr(e, t) {
		return e && t ? e === t ? !0 : e && e.nodeType === 3 ? !1 : t && t.nodeType === 3 ? Hr(e, t.parentNode) : "contains" in e ? e.contains(t) : e.compareDocumentPosition ? !!(e.compareDocumentPosition(t) & 16) : !1 : !1;
	}
	function Ur(e) {
		e = e != null && e.ownerDocument != null && e.ownerDocument.defaultView != null ? e.ownerDocument.defaultView : window;
		for (var t = zr(e.document); t instanceof e.HTMLIFrameElement;) {
			try {
				var n = typeof t.contentWindow.location.href == "string";
			} catch {
				n = !1;
			}
			if (n) e = t.contentWindow;
			else break;
			t = zr(e.document);
		}
		return t;
	}
	function Wr(e) {
		var t = e && e.nodeName && e.nodeName.toLowerCase();
		return t && (t === "input" && (e.type === "text" || e.type === "search" || e.type === "tel" || e.type === "url" || e.type === "password") || t === "textarea" || e.contentEditable === "true");
	}
	var Gr = Cn && "documentMode" in document && 11 >= document.documentMode, Kr = null, qr = null, Jr = null, Yr = !1;
	function Xr(e, t, n) {
		var r = n.window === n ? n.document : n.nodeType === 9 ? n : n.ownerDocument;
		Yr || Kr == null || Kr !== zr(r) || (r = Kr, "selectionStart" in r && Wr(r) ? r = {
			start: r.selectionStart,
			end: r.selectionEnd
		} : (r = (r.ownerDocument && r.ownerDocument.defaultView || window).getSelection(), r = {
			anchorNode: r.anchorNode,
			anchorOffset: r.anchorOffset,
			focusNode: r.focusNode,
			focusOffset: r.focusOffset
		}), Jr && Rr(Jr, r) || (Jr = r, r = Jf(qr, "onSelect"), 0 < r.length && (t = new Fn("onSelect", "select", null, t, n), e.push({
			event: t,
			listeners: r
		}), t.target = Kr)));
	}
	function Zr(e, t) {
		var n = {};
		return n[e.toLowerCase()] = t.toLowerCase(), n["Webkit" + e] = "webkit" + t, n["Moz" + e] = "moz" + t, n;
	}
	var Qr = {
		animationend: Zr("Animation", "AnimationEnd"),
		animationiteration: Zr("Animation", "AnimationIteration"),
		animationstart: Zr("Animation", "AnimationStart"),
		transitionrun: Zr("Transition", "TransitionRun"),
		transitionstart: Zr("Transition", "TransitionStart"),
		transitioncancel: Zr("Transition", "TransitionCancel"),
		transitionend: Zr("Transition", "TransitionEnd")
	}, $r = {}, ei = {};
	Cn && (ei = document.createElement("div").style, "AnimationEvent" in window || (delete Qr.animationend.animation, delete Qr.animationiteration.animation, delete Qr.animationstart.animation), "TransitionEvent" in window || delete Qr.transitionend.transition);
	function ti(e) {
		if ($r[e]) return $r[e];
		if (!Qr[e]) return e;
		var t = Qr[e], n;
		for (n in t) if (t.hasOwnProperty(n) && n in ei) return $r[e] = t[n];
		return e;
	}
	var ni = ti("animationend"), ri = ti("animationiteration"), ii = ti("animationstart"), ai = ti("transitionrun"), oi = ti("transitionstart"), si = ti("transitioncancel"), ci = ti("transitionend"), li = /* @__PURE__ */ new Map(), ui = "abort auxClick beforeToggle cancel canPlay canPlayThrough click close contextMenu copy cut drag dragEnd dragEnter dragExit dragLeave dragOver dragStart drop durationChange emptied encrypted ended error fullscreenChange fullscreenError gotPointerCapture input invalid keyDown keyPress keyUp load loadedData loadedMetadata loadStart lostPointerCapture mouseDown mouseMove mouseOut mouseOver mouseUp paste pause play playing pointerCancel pointerDown pointerMove pointerOut pointerOver pointerUp progress rateChange reset resize seeked seeking stalled submit suspend timeUpdate touchCancel touchEnd touchStart volumeChange scroll toggle touchMove waiting wheel".split(" ");
	ui.push("scrollEnd");
	function di(e, t) {
		li.set(e, t), It(t, [e]);
	}
	var fi = 0;
	function pi(e, t) {
		if (e.name != null && e.name !== "auto") return e.name;
		if (t.autoName !== null) return t.autoName;
		e = bd.identifierPrefix;
		var n = fi++;
		return e = "_" + e + "t_" + n.toString(32) + "_", t.autoName = e;
	}
	function mi(e) {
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
	function hi(e, t) {
		return e = mi(e), t = mi(t), t == null ? e === "auto" ? null : e : t === "auto" ? null : t;
	}
	var gi = typeof reportError == "function" ? reportError : function(e) {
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
	}, _i = [], vi = 0, yi = 0;
	function bi() {
		for (var e = vi, t = yi = vi = 0; t < e;) {
			var n = _i[t];
			_i[t++] = null;
			var r = _i[t];
			_i[t++] = null;
			var i = _i[t];
			_i[t++] = null;
			var a = _i[t];
			if (_i[t++] = null, r !== null && i !== null) {
				var o = r.pending;
				o === null ? i.next = i : (i.next = o.next, o.next = i), r.pending = i;
			}
			a !== 0 && wi(n, i, a);
		}
	}
	function xi(e, t, n, r) {
		_i[vi++] = e, _i[vi++] = t, _i[vi++] = n, _i[vi++] = r, yi |= r, e.lanes |= r, e = e.alternate, e !== null && (e.lanes |= r);
	}
	function Si(e, t, n, r) {
		return xi(e, t, n, r), Ti(e);
	}
	function Ci(e, t) {
		return xi(e, null, null, t), Ti(e);
	}
	function wi(e, t, n) {
		e.lanes |= n;
		var r = e.alternate;
		r !== null && (r.lanes |= n);
		for (var i = !1, a = e.return; a !== null;) a.childLanes |= n, r = a.alternate, r !== null && (r.childLanes |= n), a.tag === 22 && (e = a.stateNode, e === null || e._visibility & 1 || (i = !0)), e = a, a = a.return;
		return e.tag === 3 ? (a = e.stateNode, i && t !== null && (i = 31 - Je(n), e = a.hiddenUpdates, r = e[i], r === null ? e[i] = [t] : r.push(t), t.lane = n | 536870912), a) : null;
	}
	function Ti(e) {
		if (50 < kd) throw kd = 0, Ad = null, Error(i(185));
		for (var t = e.return; t !== null;) e = t, t = e.return;
		return e.tag === 3 ? e.stateNode : null;
	}
	var Ei = {};
	function Di(e, t, n, r) {
		this.tag = e, this.key = n, this.sibling = this.child = this.return = this.stateNode = this.type = this.elementType = null, this.index = 0, this.refCleanup = this.ref = null, this.pendingProps = t, this.dependencies = this.memoizedState = this.updateQueue = this.memoizedProps = null, this.mode = r, this.subtreeFlags = this.flags = 0, this.deletions = null, this.childLanes = this.lanes = 0, this.alternate = null;
	}
	function Oi(e, t, n, r) {
		return new Di(e, t, n, r);
	}
	function ki(e) {
		return e = e.prototype, !(!e || !e.isReactComponent);
	}
	function Ai(e, t) {
		var n = e.alternate;
		return n === null ? (n = Oi(e.tag, t, e.key, e.mode), n.elementType = e.elementType, n.type = e.type, n.stateNode = e.stateNode, n.alternate = e, e.alternate = n) : (n.pendingProps = t, n.type = e.type, n.flags = 0, n.subtreeFlags = 0, n.deletions = null), n.flags = e.flags & 0x47f00000, n.childLanes = e.childLanes, n.lanes = e.lanes, n.child = e.child, n.memoizedProps = e.memoizedProps, n.memoizedState = e.memoizedState, n.updateQueue = e.updateQueue, t = e.dependencies, n.dependencies = t === null ? null : {
			lanes: t.lanes,
			firstContext: t.firstContext
		}, n.sibling = e.sibling, n.index = e.index, n.ref = e.ref, n.refCleanup = e.refCleanup, n;
	}
	function ji(e, t) {
		e.flags &= 0x47f00002;
		var n = e.alternate;
		return n === null ? (e.childLanes = 0, e.lanes = t, e.child = null, e.subtreeFlags = 0, e.memoizedProps = null, e.memoizedState = null, e.updateQueue = null, e.dependencies = null, e.stateNode = null) : (e.childLanes = n.childLanes, e.lanes = n.lanes, e.child = n.child, e.subtreeFlags = 0, e.deletions = null, e.memoizedProps = n.memoizedProps, e.memoizedState = n.memoizedState, e.updateQueue = n.updateQueue, e.type = n.type, t = n.dependencies, e.dependencies = t === null ? null : {
			lanes: t.lanes,
			firstContext: t.firstContext
		}), e;
	}
	function Mi(e, t, n, r, a, o) {
		var s = 0;
		if (r = e, typeof r == "function") ki(r) && (s = 1);
		else if (typeof r == "string") s = qm(e, n, ve.current) ? 26 : e === "html" || e === "head" || e === "body" ? 27 : 5;
		else e: switch (r) {
			case ae: return e = Oi(31, n, t, a), e.elementType = ae, e.lanes = o, e;
			case j: return Ni(n.children, a, o, t);
			case M:
				s = 8, a |= 24;
				break;
			case ee: return e = Oi(12, n, t, a | 2), e.elementType = ee, e.lanes = o, e;
			case ne: return e = Oi(13, n, t, a), e.elementType = ne, e.lanes = o, e;
			case re: return e = Oi(19, n, t, a), e.elementType = re, e.lanes = o, e;
			case oe:
			case ce: return e = a | 32, e = Oi(30, n, t, e), e.elementType = ce, e.lanes = o, e.stateNode = {
				autoName: null,
				paired: null,
				clones: null,
				ref: null
			}, e;
			default:
				if (typeof r == "object" && r) switch (r.$$typeof) {
					case P:
						s = 10;
						break e;
					case N:
						s = 9;
						break e;
					case te:
						s = 11;
						break e;
					case F:
						s = 14;
						break e;
					case ie:
						s = 16, r = null;
						break e;
				}
				s = 29, n = Error(i(130, e === null ? "null" : typeof e, "")), r = null;
		}
		return t = Oi(s, n, t, a), t.elementType = e, t.type = r, t.lanes = o, t;
	}
	function Ni(e, t, n, r) {
		return e = Oi(7, e, r, t), e.lanes = n, e;
	}
	function Pi(e, t, n) {
		return e = Oi(6, e, null, t), e.lanes = n, e;
	}
	function Fi(e) {
		var t = Oi(18, null, null, 0);
		return t.stateNode = e, t;
	}
	function Ii(e, t, n) {
		return t = Oi(4, e.children === null ? [] : e.children, e.key, t), t.lanes = n, t.stateNode = {
			containerInfo: e.containerInfo,
			pendingChildren: null,
			implementation: e.implementation
		}, t;
	}
	var Li = /* @__PURE__ */ new WeakMap();
	function Ri(e, t) {
		if (typeof e == "object" && e) {
			var n = Li.get(e);
			return n === void 0 ? (t = {
				value: e,
				source: t,
				stack: Me(t)
			}, Li.set(e, t), t) : n;
		}
		return {
			value: e,
			source: t,
			stack: Me(t)
		};
	}
	var zi = [], Bi = 0, Vi = null, Hi = 0, Ui = [], Wi = 0, Gi = null, Ki = 1, qi = "";
	function Ji(e, t) {
		zi[Bi++] = Hi, zi[Bi++] = Vi, Vi = e, Hi = t;
	}
	function Yi(e, t, n) {
		Ui[Wi++] = Ki, Ui[Wi++] = qi, Ui[Wi++] = Gi, Gi = e;
		var r = Ki;
		e = qi;
		var i = 32 - Je(r) - 1;
		r &= ~(1 << i), n += 1;
		var a = 32 - Je(t) + i;
		if (30 < a) {
			var o = i - i % 5;
			a = (r & (1 << o) - 1).toString(32), r >>= o, i -= o, Ki = 1 << 32 - Je(t) + i | n << i | r, qi = a + e;
		} else Ki = 1 << a | n << i | r, qi = e;
	}
	function Xi(e) {
		e.return !== null && (Ji(e, 1), Yi(e, 1, 0));
	}
	function Zi(e) {
		for (; e === Vi;) Vi = zi[--Bi], zi[Bi] = null, Hi = zi[--Bi], zi[Bi] = null;
		for (; e === Gi;) Gi = Ui[--Wi], Ui[Wi] = null, qi = Ui[--Wi], Ui[Wi] = null, Ki = Ui[--Wi], Ui[Wi] = null;
	}
	function Qi(e, t) {
		Ui[Wi++] = Ki, Ui[Wi++] = qi, Ui[Wi++] = Gi, Ki = t.id, qi = t.overflow, Gi = e;
	}
	var $i = null, ea = null, W = !1, ta = null, na = !1, ra = Error(i(519));
	function ia(e) {
		throw ua(Ri(Error(i(418, 1 < arguments.length && arguments[1] !== void 0 && arguments[1] ? "text" : "HTML", "")), e)), ra;
	}
	function aa(e) {
		var t = e.stateNode, n = e.type, r = e.memoizedProps;
		switch (t[vt] = e, t[yt] = r, n) {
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
				Q("invalid", t), en(t, r.value, r.defaultValue, r.checked, r.defaultChecked, r.type, r.name, !0);
				break;
			case "select":
				Q("invalid", t);
				break;
			case "textarea": Q("invalid", t), an(t, r.value, r.defaultValue, r.children);
		}
		n = r.children, typeof n != "string" && typeof n != "number" && typeof n != "bigint" || t.textContent === "" + n || !0 === r.suppressHydrationWarning || ep(t.textContent, n) ? (r.popover != null && (Q("beforetoggle", t), Q("toggle", t)), r.onScroll != null && Q("scroll", t), r.onScrollEnd != null && Q("scrollend", t), r.onClick != null && (t.onclick = mn), t = !0) : t = !1, t || ia(e, !0);
	}
	function oa(e) {
		for ($i = e.return; $i;) switch ($i.tag) {
			case 5:
			case 31:
			case 13:
				na = !1;
				return;
			case 27:
			case 3:
				na = !0;
				return;
			default: $i = $i.return;
		}
	}
	function sa(e) {
		if (e !== $i) return !1;
		if (!W) return oa(e), W = !0, !1;
		var t = e.tag, n;
		if ((n = t !== 3 && t !== 27) && ((n = t === 5) && (n = e.type, n = n === "form" || n === "button" || pp(e.type, e.memoizedProps)), n = !n), n && ea && ia(e), oa(e), t === 13) {
			if (e = e.memoizedState, e = e === null ? null : e.dehydrated, !e) throw Error(i(317));
			ea = dm(e);
		} else if (t === 31) {
			if (e = e.memoizedState, e = e === null ? null : e.dehydrated, !e) throw Error(i(317));
			ea = dm(e);
		} else t === 27 ? (t = ea, Sp(e.type) ? (e = um, um = null, ea = e) : ea = t) : ea = $i ? lm(e.stateNode.nextSibling) : null;
		return !0;
	}
	function ca() {
		ea = $i = null, W = !1;
	}
	function la() {
		var e = ta;
		return e !== null && (fd === null ? fd = e : fd.push.apply(fd, e), ta = null), e;
	}
	function ua(e) {
		ta === null ? ta = [e] : ta.push(e);
	}
	var da = R(null), fa = null, pa = null;
	function ma(e, t, n) {
		B(da, t._currentValue), t._currentValue = n;
	}
	function ha(e) {
		e._currentValue = da.current, z(da);
	}
	function ga(e, t, n) {
		for (; e !== null;) {
			var r = e.alternate;
			if ((e.childLanes & t) === t ? r !== null && (r.childLanes & t) !== t && (r.childLanes |= t) : (e.childLanes |= t, r !== null && (r.childLanes |= t)), e === n) break;
			e = e.return;
		}
	}
	function _a(e, t, n, r) {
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
						o.lanes |= n, c = o.alternate, c !== null && (c.lanes |= n), ga(o.return, n, e), r || (s = null);
						break e;
					}
					o = c.next;
				}
			} else if (a.tag === 18) {
				if (s = a.return, s === null) throw Error(i(341));
				s.lanes |= n, o = s.alternate, o !== null && (o.lanes |= n), ga(s, n, e), s = null;
			} else a.tag === 13 && a.memoizedState !== null && a.memoizedState.dehydrated === null ? (a.lanes |= n, s = a.alternate, s !== null && (s.lanes |= n), ga(a.return, n, e), s = a.child, s = s === null ? null : s.sibling) : s = a.child;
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
	function va(e, t, n, r) {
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
					Lr(a.pendingProps.value, s.value) || (e === null ? e = [c] : e.push(c));
				}
			} else if (a === xe.current) {
				if (s = a.alternate, s === null) throw Error(i(387));
				s.memoizedState.memoizedState !== a.memoizedState.memoizedState && (e === null ? e = [sh] : e.push(sh));
			}
			a = a.return;
		}
		return e !== null && _a(t, e, n, r), t.flags |= 262144, e !== null;
	}
	function ya(e) {
		for (e = e.firstContext; e !== null;) {
			if (!Lr(e.context._currentValue, e.memoizedValue)) return !0;
			e = e.next;
		}
		return !1;
	}
	function ba(e) {
		fa = e, pa = null, e = e.dependencies, e !== null && (e.firstContext = null);
	}
	function xa(e) {
		return Ca(fa, e);
	}
	function Sa(e, t) {
		return fa === null && ba(e), Ca(e, t);
	}
	function Ca(e, t) {
		var n = t._currentValue;
		if (t = {
			context: t,
			memoizedValue: n,
			next: null
		}, pa === null) {
			if (e === null) throw Error(i(308));
			pa = t, e.dependencies = {
				lanes: 0,
				firstContext: t
			}, e.flags |= 524288;
		} else pa = pa.next = t;
		return n;
	}
	var wa = typeof AbortController < "u" ? AbortController : function() {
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
	}, Ta = t.unstable_scheduleCallback, Ea = t.unstable_NormalPriority, Da = {
		$$typeof: P,
		Consumer: null,
		Provider: null,
		_currentValue: null,
		_currentValue2: null,
		_threadCount: 0
	};
	function Oa() {
		return {
			controller: new wa(),
			data: /* @__PURE__ */ new Map(),
			refCount: 0
		};
	}
	function ka(e) {
		e.refCount--, e.refCount === 0 && Ta(Ea, function() {
			e.controller.abort();
		});
	}
	function Aa(e, t) {
		if (e.pendingLanes & 4194048) {
			var n = e.transitionTypes;
			for (n === null && (n = e.transitionTypes = []), e = 0; e < t.length; e++) {
				var r = t[e];
				n.indexOf(r) === -1 && n.push(r);
			}
		}
	}
	var ja = null;
	function Ma(e) {
		var t = e.transitionTypes;
		return e.transitionTypes = null, t;
	}
	var Na = null, Pa = 0, Fa = 0, Ia = null;
	function La(e, t) {
		if (Na === null) {
			var n = Na = [];
			Pa = 0, Fa = Pf(), Ia = {
				status: "pending",
				value: void 0,
				then: function(e) {
					n.push(e);
				}
			};
		}
		return Pa++, t.then(Ra, Ra), t;
	}
	function Ra() {
		if (--Pa === 0 && (ja = null, Na !== null)) {
			Ia !== null && (Ia.status = "fulfilled");
			var e = Na;
			Na = null, Fa = 0, Ia = null;
			for (var t = 0; t < e.length; t++) (0, e[t])();
		}
	}
	function za(e, t) {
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
	var Ba = I.S;
	I.S = function(e, t) {
		if (hd = Le(), typeof t == "object" && t && typeof t.then == "function" && La(e, t), ja !== null) for (var n = bf; n !== null;) Aa(n, ja), n = n.next;
		if (n = e.types, n !== null) {
			for (var r = bf; r !== null;) Aa(r, n), r = r.next;
			if (Fa !== 0) {
				r = ja, r === null && (r = ja = []);
				for (var i = 0; i < n.length; i++) {
					var a = n[i];
					r.indexOf(a) === -1 && r.push(a);
				}
			}
		}
		Ba !== null && Ba(e, t);
	};
	var Va = R(null);
	function Ha() {
		var e = Va.current;
		return e === null ? $u.pooledCache : e;
	}
	function Ua(e, t) {
		t === null ? B(Va, Va.current) : B(Va, t.pool);
	}
	function Wa() {
		var e = Ha();
		return e === null ? null : {
			parent: Da._currentValue,
			pool: e
		};
	}
	var Ga = Error(i(460)), Ka = Error(i(474)), qa = Error(i(542)), Ja = { then: function() {} };
	function Ya(e) {
		return e = e.status, e === "fulfilled" || e === "rejected";
	}
	function Xa(e, t, n) {
		switch (n = e[n], n === void 0 ? e.push(t) : n !== t && (t.then(mn, mn), t = n), t.status) {
			case "fulfilled": return t.value;
			case "rejected": throw e = t.reason, eo(e), e === void 0 && !("reason" in t) ? Error(i(600)) : e;
			default:
				if (typeof t.status == "string") t.then(mn, mn);
				else {
					if (e = $u, e !== null && 100 < e.shellSuspendCounter) throw Error(i(482));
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
					case "rejected": throw e = t.reason, eo(e), e;
				}
				throw Qa = t, Ga;
		}
	}
	function Za(e) {
		try {
			return (0, e._init)(e._payload);
		} catch (e) {
			throw typeof e == "object" && e && typeof e.then == "function" ? (Qa = e, Ga) : e;
		}
	}
	var Qa = null;
	function $a() {
		if (Qa === null) throw Error(i(459));
		var e = Qa;
		return Qa = null, e;
	}
	function eo(e) {
		if (e === Ga || e === qa) throw Error(i(483));
	}
	var to = null, no = 0;
	function ro(e) {
		var t = no;
		return no += 1, to === null && (to = []), Xa(to, e, t);
	}
	function io(e, t) {
		t = t.props.ref, e.ref = t === void 0 ? null : t;
	}
	function ao(e, t) {
		throw t.$$typeof === O ? Error(i(525)) : (e = Object.prototype.toString.call(t), Error(i(31, e === "[object Object]" ? "object with keys {" + Object.keys(t).join(", ") + "}" : e)));
	}
	function oo(e) {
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
			return e = Ai(e, t), e.index = 0, e.sibling = null, e;
		}
		function o(t, n, r) {
			return t.index = r, e ? (r = t.alternate, r === null ? (t.flags |= 0x8000002, n) : (r = r.index, r < n ? (t.flags |= 2, n) : r)) : (t.flags |= 1048576, n);
		}
		function s(t) {
			return e && t.alternate === null && (t.flags |= 0x8000002), t;
		}
		function c(e, t, n, r) {
			return t === null || t.tag !== 6 ? (t = Pi(n, e.mode, r), t.return = e, t) : (t = a(t, n), t.return = e, t);
		}
		function l(e, t, n, r) {
			var i = n.type;
			return i === j ? (e = d(e, t, n.props.children, r, n.key), io(e, n), e) : t !== null && (t.elementType === i || typeof i == "object" && i && i.$$typeof === ie && Za(i) === t.type) ? (t = a(t, n.props), io(t, n), t.return = e, t) : (t = Mi(n.type, n.key, n.props, null, e.mode, r), io(t, n), t.return = e, t);
		}
		function u(e, t, n, r) {
			return t === null || t.tag !== 4 || t.stateNode.containerInfo !== n.containerInfo || t.stateNode.implementation !== n.implementation ? (t = Ii(n, e.mode, r), t.return = e, t) : (t = a(t, n.children || []), t.return = e, t);
		}
		function d(e, t, n, r, i) {
			return t === null || t.tag !== 7 ? (t = Ni(n, e.mode, r, i), t.return = e, t) : (t = a(t, n), t.return = e, t);
		}
		function f(e, t, n) {
			if (typeof t == "string" && t !== "" || typeof t == "number" || typeof t == "bigint") return t = Pi("" + t, e.mode, n), t.return = e, t;
			if (typeof t == "object" && t) {
				switch (t.$$typeof) {
					case k: return n = Mi(t.type, t.key, t.props, null, e.mode, n), io(n, t), n.return = e, n;
					case A: return t = Ii(t, e.mode, n), t.return = e, t;
					case ie: return t = Za(t), f(e, t, n);
				}
				if (me(t) || de(t)) return t = Ni(t, e.mode, n, null), t.return = e, t;
				if (typeof t.then == "function") return f(e, ro(t), n);
				if (t.$$typeof === P) return f(e, Sa(e, t), n);
				ao(e, t);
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
					case ie: return n = Za(n), p(e, t, n, r);
				}
				if (me(n) || de(n)) return i === null ? d(e, t, n, r, null) : null;
				if (typeof n.then == "function") return p(e, t, ro(n), r);
				if (n.$$typeof === P) return p(e, t, Sa(e, n), r);
				ao(e, n);
			}
			return null;
		}
		function m(e, t, n, r, i) {
			if (typeof r == "string" && r !== "" || typeof r == "number" || typeof r == "bigint") return e = e.get(n) || null, c(t, e, "" + r, i);
			if (typeof r == "object" && r) {
				switch (r.$$typeof) {
					case k: return e = e.get(r.key === null ? n : r.key) || null, l(t, e, r, i);
					case A: return e = e.get(r.key === null ? n : r.key) || null, u(t, e, r, i);
					case ie: return r = Za(r), m(e, t, n, r, i);
				}
				if (me(r) || de(r)) return e = e.get(n) || null, d(t, e, r, i, null);
				if (typeof r.then == "function") return m(e, t, n, ro(r), i);
				if (r.$$typeof === P) return m(e, t, n, Sa(t, r), i);
				ao(t, r);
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
			if (h === s.length) return n(i, d), W && Ji(i, h), l;
			if (d === null) {
				for (; h < s.length; h++) d = f(i, s[h], c), d !== null && (a = o(d, a, h), u === null ? l = d : u.sibling = d, u = d);
				return W && Ji(i, h), l;
			}
			for (d = r(d); h < s.length; h++) g = m(d, i, h, s[h], c), g !== null && (e && (_ = g.alternate, _ !== null && d.delete(_.key === null ? h : _.key)), a = o(g, a, h), u === null ? l = g : u.sibling = g, u = g);
			return e && d.forEach(function(e) {
				return t(i, e);
			}), W && Ji(i, h), l;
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
			if (v.done) return n(a, h), W && Ji(a, g), u;
			if (h === null) {
				for (; !v.done; g++, v = c.next()) v = f(a, v.value, l), v !== null && (s = o(v, s, g), d === null ? u = v : d.sibling = v, d = v);
				return W && Ji(a, g), u;
			}
			for (h = r(h); !v.done; g++, v = c.next()) v = m(h, a, g, v.value, l), v !== null && (e && (_ = v.alternate, _ !== null && h.delete(_.key === null ? g : _.key)), s = o(v, s, g), d === null ? u = v : d.sibling = v, d = v);
			return e && h.forEach(function(e) {
				return t(a, e);
			}), W && Ji(a, g), u;
		}
		function _(e, r, o, c) {
			if (typeof o == "object" && o && o.type === j && o.key === null && o.props.ref === void 0 && (o = o.props.children), typeof o == "object" && o) {
				switch (o.$$typeof) {
					case k:
						e: {
							for (var l = o.key; r !== null;) {
								if (r.key === l) {
									if (l = o.type, l === j) {
										if (r.tag === 7) {
											n(e, r.sibling), c = a(r, o.props.children), io(c, o), c.return = e, e = c;
											break e;
										}
									} else if (r.elementType === l || typeof l == "object" && l && l.$$typeof === ie && Za(l) === r.type) {
										n(e, r.sibling), c = a(r, o.props), io(c, o), c.return = e, e = c;
										break e;
									}
									n(e, r);
									break;
								}
								t(e, r), r = r.sibling;
							}
							o.type === j ? (c = Ni(o.props.children, e.mode, c, o.key), io(c, o), c.return = e, e = c) : (c = Mi(o.type, o.key, o.props, null, e.mode, c), io(c, o), c.return = e, e = c);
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
							c = Ii(o, e.mode, c), c.return = e, e = c;
						}
						return s(e);
					case ie: return o = Za(o), _(e, r, o, c);
				}
				if (me(o)) return h(e, r, o, c);
				if (de(o)) {
					if (l = de(o), typeof l != "function") throw Error(i(150));
					return o = l.call(o), g(e, r, o, c);
				}
				if (typeof o.then == "function") return _(e, r, ro(o), c);
				if (o.$$typeof === P) return _(e, r, Sa(e, o), c);
				ao(e, o);
			}
			return typeof o == "string" && o !== "" || typeof o == "number" || typeof o == "bigint" ? (o = "" + o, r !== null && r.tag === 6 ? (n(e, r.sibling), c = a(r, o), c.return = e, e = c) : (n(e, r), c = Pi(o, e.mode, c), c.return = e, e = c), s(e)) : n(e, r);
		}
		return function(e, t, n, r) {
			try {
				no = 0;
				var i = _(e, t, n, r);
				return to = null, i;
			} catch (t) {
				if (t === Ga || t === qa) throw t;
				var a = Oi(29, t, null, e.mode);
				return a.lanes = r, a.return = e, a;
			}
		};
	}
	var so = oo(!0), co = oo(!1), lo = !1;
	function uo(e) {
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
	function fo(e, t) {
		e = e.updateQueue, t.updateQueue === e && (t.updateQueue = {
			baseState: e.baseState,
			firstBaseUpdate: e.firstBaseUpdate,
			lastBaseUpdate: e.lastBaseUpdate,
			shared: e.shared,
			callbacks: null
		});
	}
	function po(e) {
		return {
			lane: e,
			tag: 0,
			payload: null,
			callback: null,
			next: null
		};
	}
	function mo(e, t, n) {
		var r = e.updateQueue;
		if (r === null) return null;
		if (r = r.shared, q & 2) {
			var i = r.pending;
			return i === null ? t.next = t : (t.next = i.next, i.next = t), r.pending = t, t = Ti(e), wi(e, null, n), t;
		}
		return xi(e, r, t, n), Ti(e);
	}
	function ho(e, t, n) {
		if (t = t.updateQueue, t !== null && (t = t.shared, n & 4194048)) {
			var r = t.lanes;
			r &= e.pendingLanes, n |= r, t.lanes = n, dt(e, n);
		}
	}
	function go(e, t) {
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
	var _o = !1;
	function vo() {
		if (_o) {
			var e = Ia;
			if (e !== null) throw e;
		}
	}
	function yo(e, t, n, r) {
		_o = !1;
		var i = e.updateQueue;
		lo = !1;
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
					f !== 0 && f === Fa && (_o = !0), u !== null && (u = u.next = {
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
							case 2: lo = !0;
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
	function bo(e, t) {
		if (typeof e != "function") throw Error(i(191, e));
		e.call(t);
	}
	function xo(e, t) {
		var n = e.callbacks;
		if (n !== null) for (e.callbacks = null, e = 0; e < n.length; e++) bo(n[e], t);
	}
	var So = R(null), Co = R(0);
	function wo(e, t) {
		e = id, B(Co, e), B(So, t), id = e | t.baseLanes;
	}
	function To() {
		B(Co, id), B(So, So.current);
	}
	function Eo() {
		id = Co.current, z(So), z(Co);
	}
	var Do = R(null), Oo = null;
	function ko(e) {
		var t = e.alternate;
		B(Po, Po.current & 1), B(Do, e), Oo === null && (t === null || So.current !== null || t.memoizedState !== null) && (Oo = e);
	}
	function Ao(e) {
		B(Po, Po.current), B(Do, e), Oo === null && (Oo = e);
	}
	function jo(e) {
		e.tag === 22 ? (B(Po, Po.current), B(Do, e), Oo === null && (Oo = e)) : Mo();
	}
	function Mo() {
		B(Po, Po.current), B(Do, Do.current);
	}
	function No(e) {
		z(Do), Oo === e && (Oo = null), z(Po);
	}
	var Po = R(0);
	function Fo(e, t) {
		B(Do, Do.current), B(Po, t);
	}
	function Io(e) {
		z(Po), z(Do), Oo === e && (Oo = null);
	}
	function Lo(e) {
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
	var Ro = 0, G = null, zo = null, Bo = null, Vo = !1, Ho = !1, Uo = !1, Wo = 0, Go = 0, Ko = null, qo = 0;
	function Jo() {
		throw Error(i(321));
	}
	function Yo(e, t) {
		if (t === null) return !1;
		for (var n = 0; n < t.length && n < e.length; n++) if (!Lr(e[n], t[n])) return !1;
		return !0;
	}
	function Xo(e, t, n, r, i, a) {
		return Ro = a, G = t, t.memoizedState = null, t.updateQueue = null, t.lanes = 0, I.H = e === null || e.memoizedState === null ? pc : mc, Uo = !1, a = n(r, i), Uo = !1, Ho && (a = Qo(t, n, r, i)), Zo(e), a;
	}
	function Zo(e) {
		I.H = fc;
		var t = zo !== null && zo.next !== null;
		if (Ro = 0, Bo = zo = G = null, Vo = !1, Go = 0, Ko = null, t) throw Error(i(300));
		e === null || jc || (e = e.dependencies, e !== null && ya(e) && (jc = !0));
	}
	function Qo(e, t, n, r) {
		G = e;
		var a = 0;
		do {
			if (Ho && (Ko = null), Go = 0, Ho = !1, 25 <= a) throw Error(i(301));
			if (a += 1, Bo = zo = null, e.updateQueue != null) {
				var o = e.updateQueue;
				o.lastEffect = null, o.events = null, o.stores = null, o.memoCache != null && (o.memoCache.index = 0);
			}
			I.H = hc, o = t(n, r);
		} while (Ho);
		return o;
	}
	function $o() {
		var e = I.H, t = e.useState()[0];
		return t = typeof t.then == "function" ? os(t) : t, e = e.useState()[0], (zo === null ? null : zo.memoizedState) !== e && (G.flags |= 1024), t;
	}
	function es() {
		var e = Wo !== 0;
		return Wo = 0, e;
	}
	function ts(e, t, n) {
		t.updateQueue = e.updateQueue, t.flags &= -2053, e.lanes &= ~n;
	}
	function ns(e) {
		if (Vo) {
			for (e = e.memoizedState; e !== null;) {
				var t = e.queue;
				t !== null && (t.pending = null), e = e.next;
			}
			Vo = !1;
		}
		Ro = 0, Bo = zo = G = null, Ho = !1, Go = Wo = 0, Ko = null;
	}
	function rs() {
		var e = {
			memoizedState: null,
			baseState: null,
			baseQueue: null,
			queue: null,
			next: null
		};
		return Bo === null ? G.memoizedState = Bo = e : Bo = Bo.next = e, Bo;
	}
	function is() {
		if (zo === null) {
			var e = G.alternate;
			e = e === null ? null : e.memoizedState;
		} else e = zo.next;
		var t = Bo === null ? G.memoizedState : Bo.next;
		if (t !== null) Bo = t, zo = e;
		else {
			if (e === null) throw G.alternate === null ? Error(i(467)) : Error(i(310));
			zo = e, e = {
				memoizedState: zo.memoizedState,
				baseState: zo.baseState,
				baseQueue: zo.baseQueue,
				queue: zo.queue,
				next: null
			}, Bo === null ? G.memoizedState = Bo = e : Bo = Bo.next = e;
		}
		return Bo;
	}
	function as() {
		return {
			lastEffect: null,
			events: null,
			stores: null,
			memoCache: null
		};
	}
	function os(e) {
		var t = Go;
		return Go += 1, Ko === null && (Ko = []), e = Xa(Ko, e, t), t = G, (Bo === null ? t.memoizedState : Bo.next) === null && (t = t.alternate, I.H = t === null || t.memoizedState === null ? pc : mc), e;
	}
	function ss(e) {
		if (typeof e == "object" && e) {
			if (typeof e.then == "function") return os(e);
			if (e.$$typeof === le) return;
			if (e.$$typeof === P) return xa(e);
		}
		throw Error(i(438, String(e)));
	}
	function cs(e) {
		var t = null, n = G.updateQueue;
		if (n !== null && (t = n.memoCache), t == null) {
			var r = G.alternate;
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
		}, n === null && (n = as(), G.updateQueue = n), n.memoCache = t, n = t.data[t.index], n === void 0) for (n = t.data[t.index] = Array(e), r = 0; r < e; r++) n[r] = se;
		return t.index++, n;
	}
	function ls(e, t) {
		return typeof t == "function" ? t(e) : t;
	}
	function us(e) {
		return ds(is(), zo, e);
	}
	function ds(e, t, n) {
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
				if (f === u.lane ? (Ro & f) === f : (Y & f) === f) {
					var p = u.revertLane;
					if (p === 0) l !== null && (l = l.next = {
						lane: 0,
						revertLane: 0,
						gesture: null,
						action: u.action,
						hasEagerState: u.hasEagerState,
						eagerState: u.eagerState,
						next: null
					}), f === Fa && (d = !0);
					else if ((Ro & p) === p) {
						u = u.next, p === Fa && (d = !0);
						continue;
					} else f = {
						lane: 0,
						revertLane: u.revertLane,
						gesture: null,
						action: u.action,
						hasEagerState: u.hasEagerState,
						eagerState: u.eagerState,
						next: null
					}, l === null ? (c = l = f, s = o) : l = l.next = f, G.lanes |= p, od |= p;
					f = u.action, Uo && n(o, f), o = u.hasEagerState ? u.eagerState : n(o, f);
				} else p = {
					lane: f,
					revertLane: u.revertLane,
					gesture: u.gesture,
					action: u.action,
					hasEagerState: u.hasEagerState,
					eagerState: u.eagerState,
					next: null
				}, l === null ? (c = l = p, s = o) : l = l.next = p, G.lanes |= f, od |= f;
				u = u.next;
			} while (u !== null && u !== t);
			if (l === null ? s = o : l.next = c, !Lr(o, e.memoizedState) && (jc = !0, d && (n = Ia, n !== null))) throw n;
			e.memoizedState = o, e.baseState = s, e.baseQueue = l, r.lastRenderedState = o;
		}
		return a === null && (r.lanes = 0), [e.memoizedState, r.dispatch];
	}
	function fs(e) {
		var t = is(), n = t.queue;
		if (n === null) throw Error(i(311));
		n.lastRenderedReducer = e;
		var r = n.dispatch, a = n.pending, o = t.memoizedState;
		if (a !== null) {
			n.pending = null;
			var s = a = a.next;
			do
				o = e(o, s.action), s = s.next;
			while (s !== a);
			Lr(o, t.memoizedState) || (jc = !0), t.memoizedState = o, t.baseQueue === null && (t.baseState = o), n.lastRenderedState = o;
		}
		return [o, r];
	}
	function ps(e, t, n) {
		var r = G, a = is(), o = W;
		if (o) {
			if (n === void 0) throw Error(i(407));
			n = n();
		} else n = t();
		var s = !Lr((zo || a).memoizedState, n);
		if (s && (a.memoizedState = n, jc = !0), a = a.queue, Rs(gs.bind(null, r, a, e), [e]), e = a.getSnapshot !== t || s || Bo !== null && !!(Bo.memoizedState.tag & 1), Ns(e ? 9 : 8, { destroy: void 0 }, hs.bind(null, r, a, n, t), null), e) {
			if (r.flags |= 2048, $u === null) throw Error(i(349));
			o || Ro & 127 || ms(r, t, n);
		}
		return n;
	}
	function ms(e, t, n) {
		e.flags |= 16384, e = {
			getSnapshot: t,
			value: n
		}, t = G.updateQueue, t === null ? (t = as(), G.updateQueue = t, t.stores = [e]) : (n = t.stores, n === null ? t.stores = [e] : n.push(e));
	}
	function hs(e, t, n, r) {
		t.value = n, t.getSnapshot = r, _s(t) && vs(e);
	}
	function gs(e, t, n) {
		return n(function() {
			_s(t) && vs(e);
		});
	}
	function _s(e) {
		var t = e.getSnapshot;
		e = e.value;
		try {
			var n = t();
			return !Lr(e, n);
		} catch {
			return !0;
		}
	}
	function vs(e) {
		var t = Ci(e, 2);
		t !== null && Pd(t, e, 2);
	}
	function ys(e) {
		var t = rs();
		if (typeof e == "function") {
			var n = e;
			if (e = n(), Uo) {
				H(!0);
				try {
					n();
				} finally {
					H(!1);
				}
			}
		}
		return t.memoizedState = t.baseState = e, t.queue = {
			pending: null,
			lanes: 0,
			dispatch: null,
			lastRenderedReducer: ls,
			lastRenderedState: e
		}, t;
	}
	function bs(e, t, n, r) {
		return e.baseState = n, ds(e, zo, typeof r == "function" ? r : ls);
	}
	function xs(e, t, n, r, a) {
		if (lc(e)) throw Error(i(485));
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
			I.T === null ? o.isTransition = !1 : n(!0), r(o), n = t.pending, n === null ? (o.next = t.pending = o, Ss(t, o)) : (o.next = n.next, t.pending = n.next = o);
		}
	}
	function Ss(e, t) {
		var n = t.action, r = t.payload, i = e.state;
		if (t.isTransition) {
			var a = I.T, o = {};
			o.types = a === null ? null : a.types, I.T = o;
			try {
				var s = n(i, r), c = I.S;
				c !== null && c(o, s), Cs(e, t, s);
			} catch (n) {
				Ts(e, t, n);
			} finally {
				a !== null && o.types !== null && (a.types = o.types), I.T = a;
			}
		} else try {
			a = n(i, r), Cs(e, t, a);
		} catch (n) {
			Ts(e, t, n);
		}
	}
	function Cs(e, t, n) {
		typeof n == "object" && n && typeof n.then == "function" ? n.then(function(n) {
			ws(e, t, n);
		}, function(n) {
			return Ts(e, t, n);
		}) : ws(e, t, n);
	}
	function ws(e, t, n) {
		t.status = "fulfilled", t.value = n, Es(t), e.state = n, t = e.pending, t !== null && (n = t.next, n === t ? e.pending = null : (n = n.next, t.next = n, Ss(e, n)));
	}
	function Ts(e, t, n) {
		var r = e.pending;
		if (e.pending = null, r !== null) {
			r = r.next;
			do
				t.status = "rejected", t.reason = n, Es(t), t = t.next;
			while (t !== r);
		}
		e.action = null;
	}
	function Es(e) {
		e = e.listeners;
		for (var t = 0; t < e.length; t++) (0, e[t])();
	}
	function Ds(e, t) {
		return t;
	}
	function Os(e, t) {
		if (W) {
			var n = $u.formState;
			if (n !== null) {
				e: {
					var r = G;
					if (W) {
						if (ea) {
							t: {
								for (var i = ea, a = na; i.nodeType !== 8;) if (!a || (i = lm(i.nextSibling), i === null)) {
									i = null;
									break t;
								}
								a = i.data, i = a === "F!" || a === "F" ? i : null;
							}
							if (i) {
								ea = lm(i.nextSibling), r = i.data === "F!";
								break e;
							}
						}
						ia(r);
					}
					r = !1;
				}
				r && (t = n[0]);
			}
		}
		return n = rs(), n.memoizedState = n.baseState = t, r = {
			pending: null,
			lanes: 0,
			dispatch: null,
			lastRenderedReducer: Ds,
			lastRenderedState: t
		}, n.queue = r, n = oc.bind(null, G, r), r.dispatch = n, r = ys(!1), a = cc.bind(null, G, !1, r.queue), r = rs(), i = {
			state: t,
			dispatch: null,
			action: e,
			pending: null
		}, r.queue = i, n = xs.bind(null, G, i, a, n), i.dispatch = n, r.memoizedState = e, [
			t,
			n,
			!1
		];
	}
	function ks(e) {
		return As(is(), zo, e);
	}
	function As(e, t, n) {
		if (t = ds(e, t, Ds)[0], e = us(ls)[0], typeof t == "object" && t && typeof t.then == "function") try {
			var r = os(t);
		} catch (e) {
			throw e === Ga ? qa : e;
		}
		else r = t;
		t = is();
		var i = t.queue, a = i.dispatch;
		return n !== t.memoizedState && (G.flags |= 2048, Ns(9, { destroy: void 0 }, js.bind(null, i, n), null)), [
			r,
			a,
			e
		];
	}
	function js(e, t) {
		e.action = t;
	}
	function Ms(e) {
		var t = is(), n = zo;
		if (n !== null) return As(t, n, e);
		is(), t = t.memoizedState, n = is();
		var r = n.queue.dispatch;
		return n.memoizedState = e, [
			t,
			r,
			!1
		];
	}
	function Ns(e, t, n, r) {
		return e = {
			tag: e,
			create: n,
			deps: r,
			inst: t,
			next: null
		}, t = G.updateQueue, t === null && (t = as(), G.updateQueue = t), n = t.lastEffect, n === null ? t.lastEffect = e.next = e : (r = n.next, n.next = e, e.next = r, t.lastEffect = e), e;
	}
	function Ps() {
		return is().memoizedState;
	}
	function Fs(e, t, n, r) {
		var i = rs();
		G.flags |= e, i.memoizedState = Ns(1 | t, { destroy: void 0 }, n, r === void 0 ? null : r);
	}
	function Is(e, t, n, r) {
		var i = is();
		r = r === void 0 ? null : r;
		var a = i.memoizedState.inst;
		zo !== null && r !== null && Yo(r, zo.memoizedState.deps) ? i.memoizedState = Ns(t, a, n, r) : (G.flags |= e, i.memoizedState = Ns(1 | t, a, n, r));
	}
	function Ls(e, t) {
		Fs(8390656, 8, e, t);
	}
	function Rs(e, t) {
		Is(2048, 8, e, t);
	}
	function zs(e) {
		G.flags |= 4;
		var t = G.updateQueue;
		if (t === null) t = as(), G.updateQueue = t, t.events = [e];
		else {
			var n = t.events;
			n === null ? t.events = [e] : n.push(e);
		}
	}
	function Bs(e) {
		var t = is().memoizedState;
		return zs({
			ref: t,
			nextImpl: e
		}), function() {
			if (q & 2) throw Error(i(440));
			return t.impl.apply(void 0, arguments);
		};
	}
	function Vs(e, t) {
		return Is(4, 2, e, t);
	}
	function Hs(e, t) {
		return Is(4, 4, e, t);
	}
	function Us(e, t) {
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
	function Ws(e, t, n) {
		n = n == null ? null : n.concat([e]), Is(4, 4, Us.bind(null, t, e), n);
	}
	function Gs() {}
	function Ks(e, t) {
		var n = is();
		t = t === void 0 ? null : t;
		var r = n.memoizedState;
		return t !== null && Yo(t, r[1]) ? r[0] : (n.memoizedState = [e, t], e);
	}
	function qs(e, t) {
		var n = is();
		t = t === void 0 ? null : t;
		var r = n.memoizedState;
		if (t !== null && Yo(t, r[1])) return r[0];
		if (r = e(), Uo) {
			H(!0);
			try {
				e();
			} finally {
				H(!1);
			}
		}
		return n.memoizedState = [r, t], r;
	}
	function Js(e, t, n) {
		return n === void 0 || Ro & 0x40000000 && !(Y & 261930) ? e.memoizedState = t : (e.memoizedState = n, e = Md(), G.lanes |= e, od |= e, n);
	}
	function Ys(e, t, n, r) {
		return Lr(n, t) ? n : So.current === null ? !(Ro & 106) || Ro & 0x40000000 && !(Y & 261930) ? (jc = !0, e.memoizedState = n) : (e = Md(), G.lanes |= e, od |= e, t) : (e = Js(e, n, r), Lr(e, t) || (jc = !0), e);
	}
	function Xs(e, t, n, r, i) {
		var a = L.p;
		L.p = a !== 0 && 8 > a ? a : 8;
		var o = I.T, s = {};
		s.types = o === null ? null : o.types, I.T = s, cc(e, !1, t, n);
		try {
			var c = i(), l = I.S;
			l !== null && l(s, c), typeof c == "object" && c && typeof c.then == "function" ? sc(e, t, za(c, r), jd(e)) : sc(e, t, r, jd(e));
		} catch (n) {
			sc(e, t, {
				then: function() {},
				status: "rejected",
				reason: n
			}, jd());
		} finally {
			L.p = a, o !== null && s.types !== null && (o.types = s.types), I.T = o;
		}
	}
	function Zs() {}
	function Qs(e, t, n, r) {
		if (e.tag !== 5) throw Error(i(476));
		Xs(e, $s(e).queue, t, he, n === null ? Zs : function() {
			return ec(e), n(r);
		});
	}
	function $s(e) {
		var t = e.memoizedState;
		if (t !== null) return t;
		t = {
			memoizedState: he,
			baseState: he,
			baseQueue: null,
			queue: {
				pending: null,
				lanes: 0,
				dispatch: null,
				lastRenderedReducer: ls,
				lastRenderedState: he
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
				lastRenderedReducer: ls,
				lastRenderedState: n
			},
			next: null
		}, e.memoizedState = t, e = e.alternate, e !== null && (e.memoizedState = t), t;
	}
	function ec(e) {
		var t = $s(e);
		t.next === null && (t = e.alternate.memoizedState), sc(e, t.next.queue, {}, jd());
	}
	function tc() {
		return xa(sh);
	}
	function nc() {
		return is().memoizedState;
	}
	function rc() {
		return is().memoizedState;
	}
	function ic(e) {
		for (var t = e.return; t !== null;) {
			switch (t.tag) {
				case 24:
				case 3:
					var n = jd();
					e = po(n);
					var r = mo(t, e, n);
					r !== null && (Pd(r, t, n), ho(r, t, n)), t = { cache: Oa() }, e.payload = t;
					return;
			}
			t = t.return;
		}
	}
	function ac(e, t, n) {
		var r = jd();
		n = {
			lane: r,
			revertLane: 0,
			gesture: null,
			action: n,
			hasEagerState: !1,
			eagerState: null,
			next: null
		}, lc(e) ? uc(t, n) : (n = Si(e, t, n, r), n !== null && (Pd(n, e, r), dc(n, t, r)));
	}
	function oc(e, t, n) {
		sc(e, t, n, jd());
	}
	function sc(e, t, n, r) {
		var i = {
			lane: r,
			revertLane: 0,
			gesture: null,
			action: n,
			hasEagerState: !1,
			eagerState: null,
			next: null
		};
		if (lc(e)) uc(t, i);
		else {
			var a = e.alternate;
			if (e.lanes === 0 && (a === null || a.lanes === 0) && (a = t.lastRenderedReducer, a !== null)) try {
				var o = t.lastRenderedState, s = a(o, n);
				if (i.hasEagerState = !0, i.eagerState = s, Lr(s, o)) return xi(e, t, i, 0), $u === null && bi(), !1;
			} catch {}
			if (n = Si(e, t, i, r), n !== null) return Pd(n, e, r), dc(n, t, r), !0;
		}
		return !1;
	}
	function cc(e, t, n, r) {
		if (r = {
			lane: 2,
			revertLane: Pf(),
			gesture: null,
			action: r,
			hasEagerState: !1,
			eagerState: null,
			next: null
		}, lc(e)) {
			if (t) throw Error(i(479));
		} else t = Si(e, n, r, 2), t !== null && Pd(t, e, 2);
	}
	function lc(e) {
		var t = e.alternate;
		return e === G || t !== null && t === G;
	}
	function uc(e, t) {
		Ho = Vo = !0;
		var n = e.pending;
		n === null ? t.next = t : (t.next = n.next, n.next = t), e.pending = t;
	}
	function dc(e, t, n) {
		if (n & 4194048) {
			var r = t.lanes;
			r &= e.pendingLanes, n |= r, t.lanes = n, dt(e, n);
		}
	}
	var fc = {
		readContext: xa,
		use: ss,
		useCallback: Jo,
		useContext: Jo,
		useEffect: Jo,
		useImperativeHandle: Jo,
		useLayoutEffect: Jo,
		useInsertionEffect: Jo,
		useMemo: Jo,
		useReducer: Jo,
		useRef: Jo,
		useState: Jo,
		useDebugValue: Jo,
		useDeferredValue: Jo,
		useTransition: Jo,
		useSyncExternalStore: Jo,
		useId: Jo,
		useHostTransitionStatus: Jo,
		useFormState: Jo,
		useActionState: Jo,
		useOptimistic: Jo,
		useMemoCache: Jo,
		useCacheRefresh: Jo,
		useEffectEvent: Jo
	}, pc = {
		readContext: xa,
		use: ss,
		useCallback: function(e, t) {
			return rs().memoizedState = [e, t === void 0 ? null : t], e;
		},
		useContext: xa,
		useEffect: Ls,
		useImperativeHandle: function(e, t, n) {
			n = n == null ? null : n.concat([e]), Fs(4194308, 4, Us.bind(null, t, e), n);
		},
		useLayoutEffect: function(e, t) {
			return Fs(4194308, 4, e, t);
		},
		useInsertionEffect: function(e, t) {
			Fs(4, 2, e, t);
		},
		useMemo: function(e, t) {
			var n = rs();
			t = t === void 0 ? null : t;
			var r = e();
			if (Uo) {
				H(!0);
				try {
					e();
				} finally {
					H(!1);
				}
			}
			return n.memoizedState = [r, t], r;
		},
		useReducer: function(e, t, n) {
			var r = rs();
			if (n !== void 0) {
				var i = n(t);
				if (Uo) {
					H(!0);
					try {
						n(t);
					} finally {
						H(!1);
					}
				}
			} else i = t;
			return r.memoizedState = r.baseState = i, e = {
				pending: null,
				lanes: 0,
				dispatch: null,
				lastRenderedReducer: e,
				lastRenderedState: i
			}, r.queue = e, e = e.dispatch = ac.bind(null, G, e), [r.memoizedState, e];
		},
		useRef: function(e) {
			var t = rs();
			return e = { current: e }, t.memoizedState = e;
		},
		useState: function(e) {
			e = ys(e);
			var t = e.queue, n = oc.bind(null, G, t);
			return t.dispatch = n, [e.memoizedState, n];
		},
		useDebugValue: Gs,
		useDeferredValue: function(e, t) {
			return Js(rs(), e, t);
		},
		useTransition: function() {
			var e = ys(!1);
			return e = Xs.bind(null, G, e.queue, !0, !1), rs().memoizedState = e, [!1, e];
		},
		useSyncExternalStore: function(e, t, n) {
			var r = G, a = rs();
			if (W) {
				if (n === void 0) throw Error(i(407));
				n = n();
			} else {
				if (n = t(), $u === null) throw Error(i(349));
				Y & 127 || ms(r, t, n);
			}
			a.memoizedState = n;
			var o = {
				value: n,
				getSnapshot: t
			};
			return a.queue = o, Ls(gs.bind(null, r, o, e), [e]), r.flags |= 2048, Ns(9, { destroy: void 0 }, hs.bind(null, r, o, n, t), null), n;
		},
		useId: function() {
			var e = rs(), t = $u.identifierPrefix;
			if (W) {
				var n = qi, r = Ki;
				n = (r & ~(1 << 32 - Je(r) - 1)).toString(32) + n, t = "_" + t + "R_" + n, n = Wo++, 0 < n && (t += "H" + n.toString(32)), t += "_";
			} else n = qo++, t = "_" + t + "r_" + n.toString(32) + "_";
			return e.memoizedState = t;
		},
		useHostTransitionStatus: tc,
		useFormState: Os,
		useActionState: Os,
		useOptimistic: function(e) {
			var t = rs();
			t.memoizedState = t.baseState = e;
			var n = {
				pending: null,
				lanes: 0,
				dispatch: null,
				lastRenderedReducer: null,
				lastRenderedState: null
			};
			return t.queue = n, t = cc.bind(null, G, !0, n), n.dispatch = t, [e, t];
		},
		useMemoCache: cs,
		useCacheRefresh: function() {
			return rs().memoizedState = ic.bind(null, G);
		},
		useEffectEvent: function(e) {
			var t = rs(), n = { impl: e };
			return t.memoizedState = n, function() {
				if (q & 2) throw Error(i(440));
				return n.impl.apply(void 0, arguments);
			};
		}
	}, mc = {
		readContext: xa,
		use: ss,
		useCallback: Ks,
		useContext: xa,
		useEffect: Rs,
		useImperativeHandle: Ws,
		useInsertionEffect: Vs,
		useLayoutEffect: Hs,
		useMemo: qs,
		useReducer: us,
		useRef: Ps,
		useState: function() {
			return us(ls);
		},
		useDebugValue: Gs,
		useDeferredValue: function(e, t) {
			return Ys(is(), zo.memoizedState, e, t);
		},
		useTransition: function() {
			var e = us(ls)[0], t = is().memoizedState;
			return [typeof e == "boolean" ? e : os(e), t];
		},
		useSyncExternalStore: ps,
		useId: nc,
		useHostTransitionStatus: tc,
		useFormState: ks,
		useActionState: ks,
		useOptimistic: function(e, t) {
			return bs(is(), zo, e, t);
		},
		useMemoCache: cs,
		useCacheRefresh: rc,
		useEffectEvent: Bs
	}, hc = {
		readContext: xa,
		use: ss,
		useCallback: Ks,
		useContext: xa,
		useEffect: Rs,
		useImperativeHandle: Ws,
		useInsertionEffect: Vs,
		useLayoutEffect: Hs,
		useMemo: qs,
		useReducer: fs,
		useRef: Ps,
		useState: function() {
			return fs(ls);
		},
		useDebugValue: Gs,
		useDeferredValue: function(e, t) {
			var n = is();
			return zo === null ? Js(n, e, t) : Ys(n, zo.memoizedState, e, t);
		},
		useTransition: function() {
			var e = fs(ls)[0], t = is().memoizedState;
			return [typeof e == "boolean" ? e : os(e), t];
		},
		useSyncExternalStore: ps,
		useId: nc,
		useHostTransitionStatus: tc,
		useFormState: Ms,
		useActionState: Ms,
		useOptimistic: function(e, t) {
			var n = is();
			return zo === null ? (n.baseState = e, [e, n.queue.dispatch]) : bs(n, zo, e, t);
		},
		useMemoCache: cs,
		useCacheRefresh: rc,
		useEffectEvent: Bs
	};
	function gc(e, t, n, r) {
		t = e.memoizedState, n = n(r, t), n = n == null ? t : D({}, t, n), e.memoizedState = n, e.lanes === 0 && (e.updateQueue.baseState = n);
	}
	var _c = {
		enqueueSetState: function(e, t, n) {
			e = e._reactInternals;
			var r = jd(), i = po(r);
			i.payload = t, n != null && (i.callback = n), t = mo(e, i, r), t !== null && (Pd(t, e, r), ho(t, e, r));
		},
		enqueueReplaceState: function(e, t, n) {
			e = e._reactInternals;
			var r = jd(), i = po(r);
			i.tag = 1, i.payload = t, n != null && (i.callback = n), t = mo(e, i, r), t !== null && (Pd(t, e, r), ho(t, e, r));
		},
		enqueueForceUpdate: function(e, t) {
			e = e._reactInternals;
			var n = jd(), r = po(n);
			r.tag = 2, t != null && (r.callback = t), t = mo(e, r, n), t !== null && (Pd(t, e, n), ho(t, e, n));
		}
	};
	function vc(e, t, n, r, i, a, o) {
		return e = e.stateNode, typeof e.shouldComponentUpdate == "function" ? e.shouldComponentUpdate(r, a, o) : t.prototype && t.prototype.isPureReactComponent ? !Rr(n, r) || !Rr(i, a) : !0;
	}
	function yc(e, t, n, r) {
		e = t.state, typeof t.componentWillReceiveProps == "function" && t.componentWillReceiveProps(n, r), typeof t.UNSAFE_componentWillReceiveProps == "function" && t.UNSAFE_componentWillReceiveProps(n, r), t.state !== e && _c.enqueueReplaceState(t, t.state, null);
	}
	function bc(e, t) {
		var n = t;
		if ("ref" in t) for (var r in n = {}, t) r !== "ref" && (n[r] = t[r]);
		if (e = e.defaultProps) for (var i in n === t && (n = D({}, n)), e) n[i] === void 0 && (n[i] = e[i]);
		return n;
	}
	function xc(e) {
		gi(e);
	}
	function Sc(e) {
		console.error(e);
	}
	function Cc(e) {
		gi(e);
	}
	function wc(e, t) {
		try {
			(0, e.onUncaughtError)(t.value, { componentStack: t.stack });
		} catch (e) {
			setTimeout(function() {
				throw e;
			});
		}
	}
	function Tc(e, t, n) {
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
	function Ec(e, t, n) {
		return n = po(n), n.tag = 3, n.payload = { element: null }, n.callback = function() {
			wc(e, t);
		}, n;
	}
	function Dc(e) {
		return e = po(e), e.tag = 3, e;
	}
	function Oc(e, t, n, r) {
		var i = n.type.getDerivedStateFromError;
		if (typeof i == "function") {
			var a = r.value;
			e.payload = function() {
				return i(a);
			}, e.callback = function() {
				Tc(t, n, r);
			};
		}
		var o = n.stateNode;
		o !== null && typeof o.componentDidCatch == "function" && (e.callback = function() {
			Tc(t, n, r), typeof i != "function" && (vd === null ? vd = /* @__PURE__ */ new Set([this]) : vd.add(this));
			var e = r.stack;
			this.componentDidCatch(r.value, { componentStack: e === null ? "" : e });
		});
	}
	function kc(e, t, n, r, a) {
		if (n.flags |= 32768, typeof r == "object" && r && typeof r.then == "function") {
			if (t = n.alternate, t !== null && va(t, n, a, !0), n = Do.current, n !== null) {
				switch (n.tag) {
					case 31:
					case 13:
					case 19: return Oo === null ? Kd() : n.alternate === null && ad === 0 && (ad = 3), n.flags &= -257, n.flags |= 65536, n.lanes = a, r === Ja ? n.flags |= 16384 : (t = n.updateQueue, t === null ? n.updateQueue = /* @__PURE__ */ new Set([r]) : t.add(r), mf(e, r, a)), !1;
					case 22: return n.flags |= 65536, r === Ja ? n.flags |= 16384 : (t = n.updateQueue, t === null ? (t = {
						transitions: null,
						markerInstances: null,
						retryQueue: /* @__PURE__ */ new Set([r])
					}, n.updateQueue = t) : (n = t.retryQueue, n === null ? t.retryQueue = /* @__PURE__ */ new Set([r]) : n.add(r)), mf(e, r, a)), !1;
				}
				throw Error(i(435, n.tag));
			}
			return mf(e, r, a), Kd(), !1;
		}
		if (W) return t = Do.current, t === null ? (r !== ra && (t = Error(i(423), { cause: r }), ua(Ri(t, n))), e = e.current.alternate, e.flags |= 65536, a &= -a, e.lanes |= a, r = Ri(r, n), a = Ec(e.stateNode, r, a), go(e, a), ad !== 4 && (ad = 2)) : (!(t.flags & 65536) && (t.flags |= 256), t.flags |= 65536, t.lanes = a, r !== ra && (e = Error(i(422), { cause: r }), ua(Ri(e, n)))), !1;
		var o = Error(i(520), { cause: r });
		if (o = Ri(o, n), dd === null ? dd = [o] : dd.push(o), ad !== 4 && (ad = 2), t === null) return !0;
		r = Ri(r, n), n = t;
		do {
			switch (n.tag) {
				case 3: return n.flags |= 65536, e = a & -a, n.lanes |= e, e = Ec(n.stateNode, r, e), go(n, e), !1;
				case 1:
					if (t = n.type, o = n.stateNode, !(n.flags & 128) && (typeof t.getDerivedStateFromError == "function" || o !== null && typeof o.componentDidCatch == "function" && (vd === null || !vd.has(o)))) return n.flags |= 65536, a &= -a, n.lanes |= a, a = Dc(a), Oc(a, e, n, r), go(n, a), !1;
					break;
				case 22: if (n.memoizedState !== null) return n.flags |= 65536, !1;
			}
			n = n.return;
		} while (n !== null);
		return !1;
	}
	var Ac = Error(i(461)), jc = !1;
	function Mc(e, t, n, r) {
		t.child = e === null ? co(t, null, n, r) : so(t, e.child, n, r);
	}
	function Nc(e, t, n, r, i) {
		n = n.render;
		var a = t.ref;
		if ("ref" in r) {
			var o = {};
			for (var s in r) s !== "ref" && (o[s] = r[s]);
		} else o = r;
		return ba(t), r = Xo(e, t, n, o, a, i), s = es(), e !== null && !jc ? (ts(e, t, i), sl(e, t, i)) : (W && s && Xi(t), t.flags |= 1, Mc(e, t, r, i), t.child);
	}
	function Pc(e, t, n, r, i) {
		if (e === null) {
			var a = n.type;
			return typeof a == "function" && !ki(a) && a.defaultProps === void 0 && n.compare === null ? (t.tag = 15, t.type = a, Fc(e, t, a, r, i)) : (e = Mi(n.type, null, r, t, t.mode, i), e.ref = t.ref, e.return = t, t.child = e);
		}
		if (a = e.child, !cl(e, i)) {
			var o = a.memoizedProps;
			if (n = n.compare, n = n === null ? Rr : n, n(o, r) && e.ref === t.ref) return sl(e, t, i);
		}
		return t.flags |= 1, e = Ai(a, r), e.ref = t.ref, e.return = t, t.child = e;
	}
	function Fc(e, t, n, r, i) {
		if (e !== null) {
			var a = e.memoizedProps;
			if (Rr(a, r) && e.ref === t.ref) {
				if (jc = !1, t.pendingProps = r = a, cl(e, i)) e.flags & 131072 && (jc = !0);
				else return t.lanes = e.lanes, sl(e, t, i);
			}
		}
		return Uc(e, t, n, r, i);
	}
	function Ic(e, t, n, r) {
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
				return Rc(e, t, a, n, r);
			}
			if (n & 536870912) t.memoizedState = {
				baseLanes: 0,
				cachePool: null
			}, e !== null && Ua(t, a === null ? null : a.cachePool), a === null ? To() : wo(t, a), jo(t);
			else return r = t.lanes = 536870912, Rc(e, t, a === null ? n : a.baseLanes | n, n, r);
		} else a === null ? (e !== null && Ua(t, null), To(), Mo()) : (Ua(t, a.cachePool), wo(t, a), Mo(), t.memoizedState = null);
		return Mc(e, t, i, n), t.child;
	}
	function Lc(e, t) {
		return e !== null && e.tag === 22 || t.stateNode !== null || (t.stateNode = {
			_visibility: 1,
			_pendingMarkers: null,
			_retryCache: null,
			_transitions: null
		}), t.sibling;
	}
	function Rc(e, t, n, r, i) {
		var a = Ha();
		return a = a === null ? null : {
			parent: Da._currentValue,
			pool: a
		}, t.memoizedState = {
			baseLanes: n,
			cachePool: a
		}, e !== null && Ua(t, null), To(), jo(t), e !== null && va(e, t, r, !0), t.childLanes = i, null;
	}
	function zc(e, t) {
		return t = Qc({
			mode: t.mode,
			children: t.children
		}, e.mode), t.ref = e.ref, e.child = t, t.return = e, t;
	}
	function Bc(e, t, n) {
		return so(t, e.child, null, n), e = zc(t, t.pendingProps), e.flags |= 2, No(t), t.memoizedState = null, e;
	}
	function Vc(e, t, n) {
		var r = t.pendingProps, a = !!(t.flags & 128);
		if (t.flags &= -129, e === null) {
			if (W) {
				if (r.mode === "hidden") return e = zc(t, r), t.lanes = 536870912, e.memoizedState = {
					baseLanes: 0,
					cachePool: null
				}, Lc(null, e);
				if (Ao(t), (e = ea) ? (e = am(e, na), e = e !== null && e.data === "&" ? e : null, e !== null && (t.memoizedState = {
					dehydrated: e,
					treeContext: Gi === null ? null : {
						id: Ki,
						overflow: qi
					},
					retryLane: 536870912,
					hydrationErrors: null
				}, n = Fi(e), n.return = t, t.child = n, $i = t, ea = null)) : e = null, e === null) throw ia(t);
				return t.lanes = 536870912, null;
			}
			return zc(t, r);
		}
		var o = e.memoizedState;
		if (o !== null) {
			var s = o.dehydrated;
			if (Ao(t), a) {
				if (t.flags & 256) t.flags &= -257, t = Bc(e, t, n);
				else if (t.memoizedState !== null) t.child = e.child, t.flags |= 128, t = null;
				else throw Error(i(558));
			} else if (jc || va(e, t, n, !1), a = (n & e.childLanes) !== 0, jc || a) {
				if (So.current === null) {
					if (r = $u, r !== null && (s = ft(r, n), s !== 0 && s !== o.retryLane)) throw o.retryLane = s, Ci(e, s), Pd(r, e, s), Ac;
					Kd();
				}
				t = Bc(e, t, n);
			} else e = o.treeContext, ea = lm(s.nextSibling), $i = t, W = !0, ta = null, na = !1, e !== null && Qi(t, e), t = zc(t, r), t.flags |= 0x8001000;
			return t;
		}
		return e = Ai(e.child, {
			mode: r.mode,
			children: r.children
		}), e.ref = t.ref, t.child = e, e.return = t, e;
	}
	function Hc(e, t) {
		var n = t.ref;
		if (n === null) e !== null && e.ref !== null && (t.flags |= 4194816);
		else {
			if (typeof n != "function" && typeof n != "object") throw Error(i(284));
			(e === null || e.ref !== n) && (t.flags |= 4194816);
		}
	}
	function Uc(e, t, n, r, i) {
		return ba(t), n = Xo(e, t, n, r, void 0, i), r = es(), e !== null && !jc ? (ts(e, t, i), sl(e, t, i)) : (W && r && Xi(t), t.flags |= 1, Mc(e, t, n, i), t.child);
	}
	function Wc(e, t, n, r, i, a) {
		return ba(t), t.updateQueue = null, n = Qo(t, r, n, i), Zo(e), r = es(), e !== null && !jc ? (ts(e, t, a), sl(e, t, a)) : (W && r && Xi(t), t.flags |= 1, Mc(e, t, n, a), t.child);
	}
	function Gc(e, t, n, r, i) {
		if (ba(t), t.stateNode === null) {
			var a = Ei, o = n.contextType;
			typeof o == "object" && o && (a = xa(o)), a = new n(r, a), t.memoizedState = a.state !== null && a.state !== void 0 ? a.state : null, a.updater = _c, t.stateNode = a, a._reactInternals = t, a = t.stateNode, a.props = r, a.state = t.memoizedState, a.refs = {}, uo(t), o = n.contextType, a.context = typeof o == "object" && o ? xa(o) : Ei, a.state = t.memoizedState, o = n.getDerivedStateFromProps, typeof o == "function" && (gc(t, n, o, r), a.state = t.memoizedState), typeof n.getDerivedStateFromProps == "function" || typeof a.getSnapshotBeforeUpdate == "function" || typeof a.UNSAFE_componentWillMount != "function" && typeof a.componentWillMount != "function" || (o = a.state, typeof a.componentWillMount == "function" && a.componentWillMount(), typeof a.UNSAFE_componentWillMount == "function" && a.UNSAFE_componentWillMount(), o !== a.state && _c.enqueueReplaceState(a, a.state, null), yo(t, r, a, i), vo(), a.state = t.memoizedState), typeof a.componentDidMount == "function" && (t.flags |= 4194308), r = !0;
		} else if (e === null) {
			a = t.stateNode;
			var s = t.memoizedProps, c = bc(n, s);
			a.props = c;
			var l = a.context, u = n.contextType;
			o = Ei, typeof u == "object" && u && (o = xa(u));
			var d = n.getDerivedStateFromProps;
			u = typeof d == "function" || typeof a.getSnapshotBeforeUpdate == "function", s = t.pendingProps !== s, u || typeof a.UNSAFE_componentWillReceiveProps != "function" && typeof a.componentWillReceiveProps != "function" || (s || l !== o) && yc(t, a, r, o), lo = !1;
			var f = t.memoizedState;
			a.state = f, yo(t, r, a, i), vo(), l = t.memoizedState, s || f !== l || lo ? (typeof d == "function" && (gc(t, n, d, r), l = t.memoizedState), (c = lo || vc(t, n, c, r, f, l, o)) ? (u || typeof a.UNSAFE_componentWillMount != "function" && typeof a.componentWillMount != "function" || (typeof a.componentWillMount == "function" && a.componentWillMount(), typeof a.UNSAFE_componentWillMount == "function" && a.UNSAFE_componentWillMount()), typeof a.componentDidMount == "function" && (t.flags |= 4194308)) : (typeof a.componentDidMount == "function" && (t.flags |= 4194308), t.memoizedProps = r, t.memoizedState = l), a.props = r, a.state = l, a.context = o, r = c) : (typeof a.componentDidMount == "function" && (t.flags |= 4194308), r = !1);
		} else {
			a = t.stateNode, fo(e, t), o = t.memoizedProps, u = bc(n, o), a.props = u, d = t.pendingProps, f = a.context, l = n.contextType, c = Ei, typeof l == "object" && l && (c = xa(l)), s = n.getDerivedStateFromProps, (l = typeof s == "function" || typeof a.getSnapshotBeforeUpdate == "function") || typeof a.UNSAFE_componentWillReceiveProps != "function" && typeof a.componentWillReceiveProps != "function" || (o !== d || f !== c) && yc(t, a, r, c), lo = !1, f = t.memoizedState, a.state = f, yo(t, r, a, i), vo();
			var p = t.memoizedState;
			o !== d || f !== p || lo || e !== null && e.dependencies !== null && ya(e.dependencies) ? (typeof s == "function" && (gc(t, n, s, r), p = t.memoizedState), (u = lo || vc(t, n, u, r, f, p, c) || e !== null && e.dependencies !== null && ya(e.dependencies)) ? (l || typeof a.UNSAFE_componentWillUpdate != "function" && typeof a.componentWillUpdate != "function" || (typeof a.componentWillUpdate == "function" && a.componentWillUpdate(r, p, c), typeof a.UNSAFE_componentWillUpdate == "function" && a.UNSAFE_componentWillUpdate(r, p, c)), typeof a.componentDidUpdate == "function" && (t.flags |= 4), typeof a.getSnapshotBeforeUpdate == "function" && (t.flags |= 1024)) : (typeof a.componentDidUpdate != "function" || o === e.memoizedProps && f === e.memoizedState || (t.flags |= 4), typeof a.getSnapshotBeforeUpdate != "function" || o === e.memoizedProps && f === e.memoizedState || (t.flags |= 1024), t.memoizedProps = r, t.memoizedState = p), a.props = r, a.state = p, a.context = c, r = u) : (typeof a.componentDidUpdate != "function" || o === e.memoizedProps && f === e.memoizedState || (t.flags |= 4), typeof a.getSnapshotBeforeUpdate != "function" || o === e.memoizedProps && f === e.memoizedState || (t.flags |= 1024), r = !1);
		}
		return a = r, Hc(e, t), r = !!(t.flags & 128), a || r ? (a = t.stateNode, n = r && typeof n.getDerivedStateFromError != "function" ? null : a.render(), t.flags |= 1, e !== null && r ? (t.child = so(t, e.child, null, i), t.child = so(t, null, n, i)) : Mc(e, t, n, i), t.memoizedState = a.state, e = t.child) : e = sl(e, t, i), e;
	}
	function Kc(e, t, n, r) {
		return ca(), t.flags |= 256, Mc(e, t, n, r), t.child;
	}
	var qc = {
		dehydrated: null,
		treeContext: null,
		retryLane: 0,
		hydrationErrors: null
	};
	function Jc(e) {
		return {
			baseLanes: e,
			cachePool: Wa()
		};
	}
	function Yc(e, t, n) {
		return e = e === null ? 0 : e.childLanes & ~n, t && (e |= ld), e;
	}
	function Xc(e, t, n) {
		var r = t.pendingProps, i = !1, a = !!(t.flags & 128), o;
		if ((o = a) || (o = e !== null && e.memoizedState === null ? !1 : !!(Po.current & 2)), o && (i = !0, t.flags &= -129), o = !!(t.flags & 32), t.flags &= -33, e === null) {
			if (W) {
				if (i ? ko(t) : Mo(), (e = ea) ? (e = am(e, na), e = e !== null && e.data !== "&" ? e : null, e !== null && (t.memoizedState = {
					dehydrated: e,
					treeContext: Gi === null ? null : {
						id: Ki,
						overflow: qi
					},
					retryLane: 536870912,
					hydrationErrors: null
				}, n = Fi(e), n.return = t, t.child = n, $i = t, ea = null)) : e = null, e === null) throw ia(t);
				return t.lanes = sm(e) ? 32 : 536870912, null;
			}
			return a = r.children, r = r.fallback, i ? (Mo(), i = t.mode, a = Qc({
				mode: "hidden",
				children: a
			}, i), r = Ni(r, i, n, null), a.return = t, r.return = t, a.sibling = r, t.child = a, r = t.child, r.memoizedState = Jc(n), r.childLanes = Yc(e, o, n), t.memoizedState = qc, Lc(null, r)) : (ko(t), Zc(t, a));
		}
		var s = e.memoizedState;
		if (s !== null) {
			var c = s.dehydrated;
			if (c !== null) return el(e, t, a, o, r, c, s, n);
		}
		return i ? (Mo(), i = r.fallback, a = t.mode, s = e.child, c = s.sibling, r = Ai(s, {
			mode: "hidden",
			children: r.children
		}), r.subtreeFlags = s.subtreeFlags & 0x47f00000, c === null ? (i = Ni(i, a, n, null), i.flags |= 2) : i = Ai(c, i), i.return = t, r.return = t, r.sibling = i, t.child = r, Lc(null, r), r = t.child, i = e.child.memoizedState, i === null ? i = Jc(n) : (a = i.cachePool, a === null ? a = Wa() : (s = Da._currentValue, a = a.parent === s ? a : {
			parent: s,
			pool: s
		}), i = {
			baseLanes: i.baseLanes | n,
			cachePool: a
		}), r.memoizedState = i, r.childLanes = Yc(e, o, n), t.memoizedState = qc, Lc(e.child, r)) : (ko(t), n = e.child, e = n.sibling, n = Ai(n, {
			mode: "visible",
			children: r.children
		}), n.return = t, n.sibling = null, e !== null && (o = t.deletions, o === null ? (t.deletions = [e], t.flags |= 16) : o.push(e)), t.child = n, t.memoizedState = null, n);
	}
	function Zc(e, t) {
		return t = Qc({
			mode: "visible",
			children: t
		}, e.mode), t.return = e, e.child = t;
	}
	function Qc(e, t) {
		return e = Oi(22, e, null, t), e.lanes = 0, e;
	}
	function $c(e, t, n) {
		return so(t, e.child, null, n), e = Zc(t, t.pendingProps.children), e.flags |= 2, t.memoizedState = null, e;
	}
	function el(e, t, n, r, a, o, s, c) {
		if (n) return t.flags & 256 ? (ko(t), t.flags &= -257, $c(e, t, c)) : t.memoizedState === null ? (Mo(), o = a.fallback, s = t.mode, a = Qc({
			mode: "visible",
			children: a.children
		}, s), o = Ni(o, s, c, null), o.flags |= 2, a.return = t, o.return = t, a.sibling = o, t.child = a, so(t, e.child, null, c), a = t.child, a.memoizedState = Jc(c), a.childLanes = Yc(e, r, c), t.memoizedState = qc, Lc(null, a)) : (Mo(), t.child = e.child, t.flags |= 128, null);
		if (ko(t), sm(o)) {
			if (r = o.nextSibling && o.nextSibling.dataset, r) var l = r.dgst;
			return r = l, r !== "" && (a = Error(i(419)), a.stack = "", a.digest = r, ua({
				value: a,
				source: null,
				stack: null
			})), $c(e, t, c);
		}
		if (jc || va(e, t, c, !1), r = (c & e.childLanes) !== 0, jc || r) {
			if (So.current !== null) return $c(e, t, c);
			if (r = $u, r !== null && (a = ft(r, c), a !== 0 && a !== s.retryLane)) throw s.retryLane = a, Ci(e, a), Pd(r, e, a), Ac;
			return om(o) || Kd(), $c(e, t, c);
		}
		return om(o) ? (t.flags |= 192, t.child = e.child, null) : (e = s.treeContext, ea = lm(o.nextSibling), $i = t, W = !0, ta = null, na = !1, e !== null && Qi(t, e), t = Zc(t, a.children), t.flags |= 0x8001000, t);
	}
	function tl(e, t, n) {
		e.lanes |= t;
		var r = e.alternate;
		r !== null && (r.lanes |= t), ga(e.return, t, n);
	}
	function nl(e) {
		for (var t = null; e !== null;) {
			var n = e.alternate;
			n !== null && Lo(n) === null && (t = e), e = e.sibling;
		}
		return t;
	}
	function rl(e, t, n, r, i, a) {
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
	function il(e) {
		var t = e.child;
		for (e.child = null; t !== null;) {
			var n = t.sibling;
			t.sibling = e.child, e.child = t, t = n;
		}
	}
	function al(e, t, n) {
		var r = t.pendingProps, i = r.revealOrder, a = r.tail;
		r = r.children;
		var o = Po.current;
		if (t.flags & 128) return Fo(t, o), null;
		var s = !!(o & 2);
		if (s ? (o = o & 1 | 2, t.flags |= 128) : o &= 1, Fo(t, o), i === "backwards" && e !== null ? (il(e), Mc(e, t, r, n), il(e)) : Mc(e, t, r, n), r = W ? Hi : 0, !s && e !== null && e.flags & 128) e: for (e = t.child; e !== null;) {
			if (e.tag === 13) e.memoizedState !== null && tl(e, n, t);
			else if (e.tag === 19) tl(e, n, t);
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
				n = nl(t.child), n === null ? (i = t.child, t.child = null) : (i = n.sibling, n.sibling = null, il(t)), rl(t, !0, i, null, a, r);
				break;
			case "unstable_legacy-backwards":
				for (n = null, i = t.child, t.child = null; i !== null;) {
					if (e = i.alternate, e !== null && Lo(e) === null) {
						t.child = i;
						break;
					}
					e = i.sibling, i.sibling = n, n = i, i = e;
				}
				rl(t, !0, n, null, a, r);
				break;
			case "together":
				rl(t, !1, null, null, void 0, r);
				break;
			case "independent":
				t.memoizedState = null;
				break;
			default: n = nl(t.child), n === null ? (i = t.child, t.child = null) : (i = n.sibling, n.sibling = null), rl(t, !1, i, n, a, r);
		}
		return t.child;
	}
	function ol(e, t, n) {
		var r = t.pendingProps;
		return ma(t, t.type, r.value), Mc(e, t, r.children, n), t.child;
	}
	function sl(e, t, n) {
		if (e !== null && (t.dependencies = e.dependencies), od |= t.lanes, (n & t.childLanes) === 0) {
			if (e !== null) {
				if (va(e, t, n, !1), (n & t.childLanes) === 0) return null;
			} else return null;
		}
		if (e !== null && t.child !== e.child) throw Error(i(153));
		if (t.child !== null) {
			for (e = t.child, n = Ai(e, e.pendingProps), t.child = n, n.return = t; e.sibling !== null;) e = e.sibling, n = n.sibling = Ai(e, e.pendingProps), n.return = t;
			n.sibling = null;
		}
		return t.child;
	}
	function cl(e, t) {
		return (e.lanes & t) !== 0 || (e = e.dependencies, !!(e !== null && ya(e)));
	}
	function ll(e, t, n) {
		switch (t.tag) {
			case 3:
				Se(t, t.stateNode.containerInfo), ma(t, Da, e.memoizedState.cache), ca();
				break;
			case 27:
			case 5:
				we(t);
				break;
			case 4:
				Se(t, t.stateNode.containerInfo);
				break;
			case 10:
				ma(t, t.type, t.memoizedProps.value);
				break;
			case 31:
				if (t.memoizedState !== null) return t.flags |= 128, Ao(t), null;
				break;
			case 13:
				var r = t.memoizedState;
				if (r !== null) {
					if (r.dehydrated !== null) return ko(t), t.flags |= 128, null;
					r = va(e, t, n, !1);
					var i = t.child.childLanes;
					return r || (n & i) !== 0 ? Xc(e, t, n) : (ko(t), e = sl(e, t, n), e === null ? null : e.sibling);
				}
				ko(t);
				break;
			case 19:
				if (t.flags & 128) return al(e, t, n);
				if (i = !!(e.flags & 128), r = (n & t.childLanes) !== 0, r ||= (va(e, t, n, !1), (n & t.childLanes) !== 0), i) {
					if (r) return al(e, t, n);
					t.flags |= 128;
				}
				if (i = t.memoizedState, i !== null && (i.rendering = null, i.tail = null, i.lastEffect = null), Fo(t, Po.current), r) break;
				return null;
			case 22: return t.lanes = 0, Ic(e, t, n, t.pendingProps);
			case 24: ma(t, Da, e.memoizedState.cache);
		}
		return sl(e, t, n);
	}
	function ul(e, t, n) {
		if (e !== null) {
			if (e.memoizedProps !== t.pendingProps) jc = !0;
			else {
				if (!cl(e, n) && !(t.flags & 128)) return jc = !1, ll(e, t, n);
				jc = !!(e.flags & 131072);
			}
		} else jc = !1, W && t.flags & 1048576 && Yi(t, Hi, t.index);
		switch (t.lanes = 0, t.tag) {
			case 16:
				e: {
					var r = t.pendingProps;
					if (e = Za(t.elementType), t.type = e, typeof e == "function") ki(e) ? (r = bc(e, r), t.tag = 1, t = Gc(null, t, e, r, n)) : (t.tag = 0, t = Uc(null, t, e, r, n));
					else {
						if (e != null) {
							var a = e.$$typeof;
							if (a === te) {
								t.tag = 11, t = Nc(null, t, e, r, n);
								break e;
							}
							if (a === F) {
								t.tag = 14, t = Pc(null, t, e, r, n);
								break e;
							}
							if (a === P) {
								t.tag = 10, t.type = e, t = ol(null, t, n);
								break e;
							}
						}
						throw t = pe(e) || e, Error(i(306, t, ""));
					}
				}
				return t;
			case 0: return Uc(e, t, t.type, t.pendingProps, n);
			case 1: return r = t.type, a = bc(r, t.pendingProps), Gc(e, t, r, a, n);
			case 3:
				e: {
					if (Se(t, t.stateNode.containerInfo), e === null) throw Error(i(387));
					r = t.pendingProps;
					var o = t.memoizedState;
					a = o.element, fo(e, t), yo(t, r, null, n);
					var s = t.memoizedState;
					if (r = s.cache, ma(t, Da, r), r !== o.cache && _a(t, [Da], n, !0), vo(), r = s.element, o.isDehydrated) {
						if (o = {
							element: r,
							isDehydrated: !1,
							cache: s.cache
						}, t.updateQueue.baseState = o, t.memoizedState = o, t.flags & 256) {
							t = Kc(e, t, r, n);
							break e;
						}
						if (r !== a) {
							a = Ri(Error(i(424)), t), ua(a), t = Kc(e, t, r, n);
							break e;
						}
						for (e = t.stateNode.containerInfo, e = e.nodeType === 9 ? e.body : e.nodeName === "HTML" ? e.ownerDocument.body : e, ea = lm(e.firstChild), $i = t, W = !0, ta = null, na = !0, n = co(t, null, r, n), t.child = n; n;) n.flags = n.flags & -3 | 0x8001000, n = n.sibling;
					} else {
						if (ca(), r === a) {
							t = sl(e, t, n);
							break e;
						}
						Mc(e, t, r, n);
					}
					t = t.child;
				}
				return t;
			case 26: return Hc(e, t), e === null ? (n = Nm(t.type, null, t.pendingProps, null)) ? t.memoizedState = n : W || (t.stateNode = fp(t.type, t.pendingProps, be.current, t)) : t.memoizedState = Nm(t.type, e.memoizedProps, t.pendingProps, e.memoizedState), null;
			case 27: return we(t), e === null && W && (r = t.stateNode = hm(t.type, t.pendingProps, be.current), $i = t, na = !0, a = ea, Sp(t.type) ? (um = a, ea = lm(r.firstChild)) : ea = a), Mc(e, t, t.pendingProps.children, n), Hc(e, t), e === null && (t.flags |= 4194304), t.child;
			case 5: return e === null && W && ((a = r = ea) && (r = rm(r, t.type, t.pendingProps, na), r === null ? a = !1 : (t.stateNode = r, $i = t, ea = lm(r.firstChild), na = !1, a = !0)), a || ia(t)), we(t), a = t.type, o = t.pendingProps, s = e === null ? null : e.memoizedProps, r = o.children, pp(a, o) ? r = null : s !== null && pp(a, s) && (t.flags |= 32), t.memoizedState !== null && (a = Xo(e, t, $o, null, null, n), sh._currentValue = a), Hc(e, t), Mc(e, t, r, n), t.child;
			case 6: return e === null && W && ((e = n = ea) && (n = im(n, t.pendingProps, na), n === null ? e = !1 : (t.stateNode = n, $i = t, ea = null, e = !0)), e || ia(t)), null;
			case 13: return Xc(e, t, n);
			case 4: return Se(t, t.stateNode.containerInfo), r = t.pendingProps, e === null ? t.child = so(t, null, r, n) : Mc(e, t, r, n), t.child;
			case 11: return Nc(e, t, t.type, t.pendingProps, n);
			case 7: return r = t.pendingProps, Hc(e, t), Mc(e, t, r, n), t.child;
			case 8:
			case 12: return Mc(e, t, t.pendingProps.children, n), t.child;
			case 10: return ol(e, t, n);
			case 9: return a = t.type._context, r = t.pendingProps.children, ba(t), a = xa(a), r = r(a), t.flags |= 1, Mc(e, t, r, n), t.child;
			case 14: return Pc(e, t, t.type, t.pendingProps, n);
			case 15: return Fc(e, t, t.type, t.pendingProps, n);
			case 19: return al(e, t, n);
			case 31: return Vc(e, t, n);
			case 22: return Ic(e, t, n, t.pendingProps);
			case 24: return ba(t), r = xa(Da), e === null ? (a = Ha(), a === null && (a = $u, o = Oa(), a.pooledCache = o, o.refCount++, o !== null && (a.pooledCacheLanes |= n), a = o), t.memoizedState = {
				parent: r,
				cache: a
			}, uo(t), ma(t, Da, a)) : ((e.lanes & n) !== 0 && (fo(e, t), yo(t, null, null, n), vo()), a = e.memoizedState, o = t.memoizedState, a.parent === r ? (r = o.cache, ma(t, Da, r), r !== a.cache && _a(t, [Da], n, !0)) : (a = {
				parent: r,
				cache: r
			}, t.memoizedState = a, t.lanes === 0 && (t.memoizedState = t.updateQueue.baseState = a), ma(t, Da, r))), Mc(e, t, t.pendingProps.children, n), t.child;
			case 30: return t.stateNode === null && (t.stateNode = {
				autoName: null,
				paired: null,
				clones: null,
				ref: null
			}), r = t.pendingProps, r.name != null && r.name !== "auto" ? t.flags |= e === null ? 18882560 : 18874368 : W && Xi(t), e !== null && e.memoizedProps.name !== r.name ? t.flags |= 4194816 : Hc(e, t), Mc(e, t, r.children, n), t.child;
			case 29: throw t.pendingProps;
		}
		throw Error(i(156, t.tag));
	}
	function dl(e) {
		e.flags |= 4;
	}
	function fl(e, t, n, r, i) {
		var a;
		if ((a = !!(e.mode & 32)) && (a = n === null ? Jm(t, r) : Jm(t, r) && (r.src !== n.src || r.srcSet !== n.srcSet)), a) {
			if (e.flags |= 16777216, (i & 335544128) === i) {
				if (e.stateNode.complete) e.flags |= 8192;
				else if (Ud()) e.flags |= 8192;
				else throw Qa = Ja, Ka;
			}
		} else e.flags &= -16777217;
	}
	function pl(e, t) {
		if (t.type !== "stylesheet" || t.state.loading & 4) e.flags &= -16777217;
		else if (e.flags |= 16777216, !Ym(t)) {
			if (Ud()) e.flags |= 8192;
			else throw Qa = Ja, Ka;
		}
	}
	function ml(e, t) {
		t !== null && (e.flags |= 4), e.flags & 16384 && (t = e.tag === 22 ? 536870912 : ot(), e.lanes |= t, ud |= t);
	}
	function hl(e, t) {
		if (!W) switch (e.tailMode) {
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
	function gl(e) {
		var t = e.alternate !== null && e.alternate.child === e.child, n = 0, r = 0;
		if (t) for (var i = e.child; i !== null;) n |= i.lanes | i.childLanes, r |= i.subtreeFlags & 0x47f00000, r |= i.flags & 0x47f00000, i.return = e, i = i.sibling;
		else for (i = e.child; i !== null;) n |= i.lanes | i.childLanes, r |= i.subtreeFlags, r |= i.flags, i.return = e, i = i.sibling;
		return e.subtreeFlags |= r, e.childLanes = n, t;
	}
	function _l(e, t, n) {
		var r = t.pendingProps;
		switch (Zi(t), t.tag) {
			case 16:
			case 15:
			case 0:
			case 11:
			case 7:
			case 8:
			case 12:
			case 9:
			case 14:
			case 1: return gl(t), null;
			case 3: return n = t.stateNode, r = null, e !== null && (r = e.memoizedState.cache), t.memoizedState.cache !== r && (t.flags |= 2048), ha(Da), Ce(), n.pendingContext && (n.context = n.pendingContext, n.pendingContext = null), (e === null || e.child === null) && (sa(t) ? dl(t) : e === null || e.memoizedState.isDehydrated && !(t.flags & 256) || (t.flags |= 1024, la())), gl(t), null;
			case 26:
				var a = t.type, o = t.memoizedState;
				return e === null ? (dl(t), o === null ? (gl(t), fl(t, a, null, r, n)) : (gl(t), pl(t, o))) : o ? o === e.memoizedState ? (gl(t), t.flags &= -16777217) : (dl(t), gl(t), pl(t, o)) : (e = e.memoizedProps, e !== r && dl(t), gl(t), fl(t, a, e, r, n)), null;
			case 27:
				if (Te(t), n = be.current, a = t.type, e !== null && t.stateNode != null) e.memoizedProps !== r && dl(t);
				else {
					if (!r) {
						if (t.stateNode === null) throw Error(i(166));
						return gl(t), t.subtreeFlags &= -33554433, null;
					}
					e = ve.current, sa(t) ? aa(t, e) : (e = hm(a, r, n), t.stateNode = e, dl(t));
				}
				return gl(t), t.subtreeFlags &= -33554433, null;
			case 5:
				if (Te(t), a = t.type, e !== null && t.stateNode != null) e.memoizedProps !== r && dl(t);
				else {
					if (!r) {
						if (t.stateNode === null) throw Error(i(166));
						return gl(t), t.subtreeFlags &= -33554433, null;
					}
					if (o = ve.current, sa(t)) aa(t, o);
					else {
						var s = lp(be.current);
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
						o[vt] = t, o[yt] = r;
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
						r && dl(t);
					}
				}
				return gl(t), t.subtreeFlags &= -33554433, fl(t, t.type, e === null ? null : e.memoizedProps, t.pendingProps, n), null;
			case 6:
				if (e && t.stateNode != null) e.memoizedProps !== r && dl(t);
				else {
					if (typeof r != "string" && t.stateNode === null) throw Error(i(166));
					if (e = be.current, sa(t)) {
						if (e = t.stateNode, n = t.memoizedProps, r = null, a = $i, a !== null) switch (a.tag) {
							case 27:
							case 5: r = a.memoizedProps;
						}
						e[vt] = t, e = !!(e.nodeValue === n || r !== null && !0 === r.suppressHydrationWarning || ep(e.nodeValue, n)), e || ia(t, !0);
					} else e = lp(e).createTextNode(r), e[vt] = t, t.stateNode = e;
				}
				return gl(t), null;
			case 31:
				if (n = t.memoizedState, e === null || e.memoizedState !== null) {
					if (r = sa(t), n !== null) {
						if (e === null) {
							if (!r) throw Error(i(318));
							if (e = t.memoizedState, e = e === null ? null : e.dehydrated, !e) throw Error(i(557));
							e[vt] = t;
						} else ca(), !(t.flags & 128) && (t.memoizedState = null), t.flags |= 4;
						gl(t), e = !1;
					} else n = la(), e !== null && e.memoizedState !== null && (e.memoizedState.hydrationErrors = n), e = !0;
					if (!e) return t.flags & 256 ? (No(t), t) : (No(t), null);
					if (t.flags & 128) throw Error(i(558));
				}
				return gl(t), null;
			case 13:
				if (r = t.memoizedState, e === null || e.memoizedState !== null && e.memoizedState.dehydrated !== null) {
					if (a = sa(t), r !== null && r.dehydrated !== null) {
						if (e === null) {
							if (!a) throw Error(i(318));
							if (a = t.memoizedState, a = a === null ? null : a.dehydrated, !a) throw Error(i(317));
							a[vt] = t;
						} else ca(), !(t.flags & 128) && (t.memoizedState = null), t.flags |= 4;
						gl(t), a = !1;
					} else a = la(), e !== null && e.memoizedState !== null && (e.memoizedState.hydrationErrors = a), a = !0;
					if (!a) return t.flags & 256 ? (No(t), t) : (No(t), null);
				}
				return No(t), t.flags & 128 ? (t.lanes = n, t) : (n = r !== null, e = e !== null && e.memoizedState !== null, n && (r = t.child, a = null, r.alternate !== null && r.alternate.memoizedState !== null && r.alternate.memoizedState.cachePool !== null && (a = r.alternate.memoizedState.cachePool.pool), o = null, r.memoizedState !== null && r.memoizedState.cachePool !== null && (o = r.memoizedState.cachePool.pool), o !== a && (r.flags |= 2048)), n !== e && n && (t.child.flags |= 8192), ml(t, t.updateQueue), gl(t), null);
			case 4: return Ce(), e === null && Wf(t.stateNode.containerInfo), t.flags |= 67108864, gl(t), null;
			case 10: return ha(t.type), gl(t), null;
			case 19:
				if (Io(t), r = t.memoizedState, r === null) return gl(t), null;
				if (a = !!(t.flags & 128), o = r.rendering, o === null) {
					if (a) hl(r, !1);
					else {
						if (ad !== 0 || e !== null && e.flags & 128) for (e = t.child; e !== null;) {
							if (o = Lo(e), o !== null) {
								for (t.flags |= 128, hl(r, !1), e = o.updateQueue, t.updateQueue = e, ml(t, e), t.subtreeFlags = 0, e = n, n = t.child; n !== null;) ji(n, e), n = n.sibling;
								return Fo(t, Po.current & 1 | 2), W && Ji(t, r.treeForkCount), t.child;
							}
							e = e.sibling;
						}
						r.tail !== null && Le() > gd && (t.flags |= 128, a = !0, hl(r, !1), t.lanes = 4194304);
					}
				} else {
					if (!a) {
						if (e = Lo(o), e !== null) {
							if (t.flags |= 128, a = !0, e = e.updateQueue, t.updateQueue = e, ml(t, e), hl(r, !0), r.tail === null && r.tailMode !== "collapsed" && r.tailMode !== "visible" && !o.alternate && !W) return gl(t), null;
						} else 2 * Le() - r.renderingStartTime > gd && n !== 536870912 && (t.flags |= 128, a = !0, hl(r, !1), t.lanes = 4194304);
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
					return r.rendering = e, r.tail = e.sibling, r.renderingStartTime = Le(), e.sibling = null, o = Po.current, o = a ? o & 1 | 2 : o & 1, r.tailMode === "visible" || r.tailMode === "collapsed" || !n || W ? Fo(t, o) : (n = o, B(Do, t), B(Po, n), Oo === null && (Oo = t)), W && Ji(t, r.treeForkCount), e;
				}
				return gl(t), null;
			case 22:
			case 23: return No(t), Eo(), r = t.memoizedState !== null, e === null ? r && (t.flags |= 8192) : e.memoizedState !== null !== r && (t.flags |= 8192), r ? n & 536870912 && !(t.flags & 128) && (gl(t), t.subtreeFlags & 6 && (t.flags |= 8192)) : gl(t), n = t.updateQueue, n !== null && ml(t, n.retryQueue), n = null, e !== null && e.memoizedState !== null && e.memoizedState.cachePool !== null && (n = e.memoizedState.cachePool.pool), r = null, t.memoizedState !== null && t.memoizedState.cachePool !== null && (r = t.memoizedState.cachePool.pool), r !== n && (t.flags |= 2048), e !== null && z(Va), null;
			case 24: return n = null, e !== null && (n = e.memoizedState.cache), t.memoizedState.cache !== n && (t.flags |= 2048), ha(Da), gl(t), null;
			case 25: return null;
			case 30: return t.flags |= 33554432, gl(t), null;
		}
		throw Error(i(156, t.tag));
	}
	function vl(e, t) {
		switch (Zi(t), t.tag) {
			case 1: return e = t.flags, e & 65536 ? (t.flags = e & -65537 | 128, t) : null;
			case 3: return ha(Da), Ce(), e = t.flags, e & 65536 && !(e & 128) ? (t.flags = e & -65537 | 128, t) : null;
			case 26:
			case 27:
			case 5: return Te(t), null;
			case 31:
				if (t.memoizedState !== null) {
					if (No(t), t.alternate === null) throw Error(i(340));
					ca();
				}
				return e = t.flags, e & 65536 ? (t.flags = e & -65537 | 128, t) : null;
			case 13:
				if (No(t), e = t.memoizedState, e !== null && e.dehydrated !== null) {
					if (t.alternate === null) throw Error(i(340));
					ca();
				}
				return e = t.flags, e & 65536 ? (t.flags = e & -65537 | 128, t) : null;
			case 19: return Io(t), e = t.flags, e & 65536 ? (t.flags = e & -65537 | 128, e = t.memoizedState, e !== null && (e.rendering = null, e.tail = null), t.flags |= 4, t) : null;
			case 4: return Ce(), null;
			case 10: return ha(t.type), null;
			case 22:
			case 23: return No(t), Eo(), e !== null && z(Va), e = t.flags, e & 65536 ? (t.flags = e & -65537 | 128, t) : null;
			case 24: return ha(Da), null;
			default: return null;
		}
	}
	function yl(e, t) {
		switch (Zi(t), t.tag) {
			case 3:
				ha(Da), Ce();
				break;
			case 26:
			case 27:
			case 5:
				Te(t);
				break;
			case 4:
				Ce();
				break;
			case 31:
				t.memoizedState !== null && No(t);
				break;
			case 13:
				No(t);
				break;
			case 19:
				Io(t);
				break;
			case 10:
				ha(t.type);
				break;
			case 22:
			case 23:
				No(t), Eo(), e !== null && z(Va);
				break;
			case 24: ha(Da);
		}
	}
	function bl(e, t) {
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
	function xl(e, t, n) {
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
	function Sl(e) {
		var t = e.updateQueue;
		if (t !== null) {
			var n = e.stateNode;
			try {
				xo(t, n);
			} catch (t) {
				Z(e, e.return, t);
			}
		}
	}
	function Cl(e, t, n) {
		n.props = bc(e.type, e.memoizedProps), n.state = e.memoizedState;
		try {
			n.componentWillUnmount();
		} catch (n) {
			Z(e, t, n);
		}
	}
	function wl(e, t) {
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
						var i = e.stateNode, a = pi(e.memoizedProps, i);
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
	function Tl(e, t) {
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
	function El(e, t) {
		if ((e.tag === 5 || e.tag === 27 || e.tag === 6) && e.alternate === null && t !== null) for (var n = 0; n < t.length; n++) em(e.stateNode, t[n]);
	}
	function Dl(e) {
		for (var t = e.return; t !== null && (Al(t) && em(e.stateNode, t.stateNode), !kl(t));) t = t.return;
	}
	function Ol(e) {
		for (var t = e.return; t !== null && (Al(t) && tm(e.stateNode, t.stateNode), !kl(t));) t = t.return;
	}
	function kl(e) {
		return e.tag === 5 || e.tag === 3 || e.tag === 27;
	}
	function Al(e) {
		return e && e.tag === 7 && e.stateNode !== null;
	}
	function jl(e) {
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
	function Ml(e, t, n) {
		try {
			var r = e.stateNode;
			ip(r, e.type, n, t), r[yt] = t;
		} catch (t) {
			Z(e, e.return, t);
		}
	}
	function Nl(e) {
		return e.tag === 5 || e.tag === 3 || e.tag === 26 || e.tag === 27 && Sp(e.type) || e.tag === 4;
	}
	function Pl(e) {
		e: for (;;) {
			for (; e.sibling === null;) {
				if (e.return === null || Nl(e.return)) return null;
				e = e.return;
			}
			for (e.sibling.return = e.return, e = e.sibling; e.tag !== 5 && e.tag !== 6 && e.tag !== 18;) {
				if (e.tag === 27 && Sp(e.type) || e.flags & 2 || e.child === null || e.tag === 4) continue e;
				e.child.return = e, e = e.child;
			}
			if (!(e.flags & 2)) return e.stateNode;
		}
	}
	function Fl(e, t, n, r) {
		var i = e.tag;
		if (i === 5 || i === 6) i = e.stateNode, t ? (n.nodeType === 9 ? n.body : n.nodeName === "HTML" ? n.ownerDocument.body : n).insertBefore(i, t) : (t = n.nodeType === 9 ? n.body : n.nodeName === "HTML" ? n.ownerDocument.body : n, t.appendChild(i), n = n._reactRootContainer, n != null || t.onclick !== null || (t.onclick = mn)), El(e, r), U = !0;
		else if (i !== 4 && (i === 27 && (El(e, r), r = null, Sp(e.type) && (n = e.stateNode, t = null)), e = e.child, e !== null)) for (Fl(e, t, n, r), e = e.sibling; e !== null;) Fl(e, t, n, r), e = e.sibling;
	}
	function Il(e, t, n, r) {
		var i = e.tag;
		if (i === 5 || i === 6) i = e.stateNode, t ? n.insertBefore(i, t) : n.appendChild(i), El(e, r), U = !0;
		else if (i !== 4 && (i === 27 && (El(e, r), r = null, Sp(e.type) && (n = e.stateNode)), e = e.child, e !== null)) for (Il(e, t, n, r), e = e.sibling; e !== null;) Il(e, t, n, r), e = e.sibling;
	}
	function Ll(e) {
		var t = e.stateNode, n = e.memoizedProps;
		try {
			for (var r = e.type, i = t.attributes; i.length;) t.removeAttributeNode(i[0]);
			np(t, r, n), t[vt] = e, t[yt] = n;
		} catch (t) {
			Z(e, e.return, t);
		}
	}
	var Rl = !1, zl = null;
	function Bl(e) {
		(e.tag === 30 || e.subtreeFlags & 33554432) && (Rl = !0);
	}
	var Vl = null;
	function Hl() {
		var e = Vl;
		return Vl = null, e;
	}
	var Ul = 0;
	function Wl(e, t, n, r, i) {
		return Ul = 0, Gl(e.child, t, n, r, i);
	}
	function Gl(e, t, n, r, i) {
		for (var a = !1; e !== null;) {
			if (e.tag === 5) {
				var o = e.stateNode;
				if (r !== null) {
					var s = Op(o);
					r.push(s), s.view && (a = !0);
				} else a || Op(o).view && (a = !0);
				Rl = !0, Tp(o, Ul === 0 ? t : t + "_" + Ul, n), Ul++;
			} else e.tag === 22 && e.memoizedState !== null || e.tag === 30 && i || Gl(e.child, t, n, r, i) && (a = !0);
			e = e.sibling;
		}
		return a;
	}
	function Kl(e, t) {
		for (; e !== null;) e.tag === 5 ? Ep(e.stateNode, e.memoizedProps) : e.tag === 22 && e.memoizedState !== null || e.tag === 30 && t || Kl(e.child, t), e = e.sibling;
	}
	function ql(e) {
		if (e.subtreeFlags & 18874368) for (e = e.child; e !== null;) {
			if ((e.tag !== 22 || e.memoizedState === null) && (ql(e), e.tag === 30 && e.flags & 18874368 && e.stateNode.paired)) {
				var t = e.memoizedProps;
				if (t.name == null || t.name === "auto") throw Error(i(544));
				var n = t.name;
				t = hi(t.default, t.share), t !== "none" && (Wl(e, n, t, null, !1) || Kl(e.child, !1));
			}
			e = e.sibling;
		}
	}
	function Jl(e, t) {
		if (e.tag === 30) {
			var n = e.stateNode, r = e.memoizedProps, i = pi(r, n), a = hi(r.default, n.paired ? r.share : r.enter);
			a === "none" ? ql(e) : Wl(e, i, a, null, !1) ? (ql(e), n.paired || t || Nd(e, r.onEnter)) : Kl(e.child, !1);
		} else if (e.subtreeFlags & 33554432) for (e = e.child; e !== null;) Jl(e, t), e = e.sibling;
		else ql(e);
	}
	function Yl(e) {
		if (zl !== null && zl.size !== 0) {
			var t = zl;
			if (e.subtreeFlags & 18874368) for (e = e.child; e !== null;) {
				if (e.tag !== 22 || e.memoizedState === null) {
					if (e.tag === 30 && e.flags & 18874368) {
						var n = e.memoizedProps, r = n.name;
						if (r != null && r !== "auto") {
							var i = t.get(r);
							if (i !== void 0) {
								var a = hi(n.default, n.share);
								if (a !== "none" && (Wl(e, r, a, null, !1) ? (a = e.stateNode, i.paired = a, a.paired = i, Nd(e, n.onShare)) : Kl(e.child, !1)), t.delete(r), t.size === 0) break;
							}
						}
					}
					Yl(e);
				}
				e = e.sibling;
			}
		}
	}
	function Xl(e) {
		if (e.tag === 30) {
			var t = e.memoizedProps, n = pi(t, e.stateNode), r = zl === null ? void 0 : zl.get(n), i = hi(t.default, r === void 0 ? t.exit : t.share);
			i !== "none" && (Wl(e, n, i, null, !1) ? r === void 0 ? Nd(e, t.onExit) : (i = e.stateNode, r.paired = i, i.paired = r, zl.delete(n), Nd(e, t.onShare)) : Kl(e.child, !1)), zl !== null && Yl(e);
		} else if (e.subtreeFlags & 33554432) for (e = e.child; e !== null;) Xl(e), e = e.sibling;
		else zl !== null && Yl(e);
	}
	function Zl(e) {
		for (e = e.child; e !== null;) {
			if (e.tag === 30) {
				var t = e.memoizedProps, n = pi(t, e.stateNode);
				t = hi(t.default, t.update), e.flags &= -5, t !== "none" && Wl(e, n, t, e.memoizedState = [], !1);
			} else e.subtreeFlags & 33554432 && Zl(e);
			e = e.sibling;
		}
	}
	function Ql(e) {
		if (e.subtreeFlags & 18874368) for (e = e.child; e !== null;) {
			if (e.tag !== 22 || e.memoizedState === null) {
				if (e.tag === 30 && e.flags & 18874368) {
					var t = e.stateNode;
					t.paired !== null && (t.paired = null, Kl(e.child, !1));
				}
				Ql(e);
			}
			e = e.sibling;
		}
	}
	function $l(e) {
		if (e.tag === 30) e.stateNode.paired = null, Kl(e.child, !1), Ql(e);
		else if (e.subtreeFlags & 33554432) for (e = e.child; e !== null;) $l(e), e = e.sibling;
		else Ql(e);
	}
	function eu(e) {
		for (e = e.child; e !== null;) e.tag === 30 ? Kl(e.child, !1) : e.subtreeFlags & 33554432 && eu(e), e = e.sibling;
	}
	function tu(e, t, n, r, i, a, o) {
		for (var s = !1; t !== null;) {
			if (t.tag === 5) {
				var c = t.stateNode;
				if (a !== null && Ul < a.length) {
					var l = a[Ul], u = Op(c);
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
				e.flags & 4 && Tp(c, Ul === 0 ? n : n + "_" + Ul, i), s && e.flags & 4 || (Vl === null && (Vl = []), Vl.push(c, Ul === 0 ? r : r + "_" + Ul, t.memoizedProps)), Ul++;
			} else (t.tag !== 22 || t.memoizedState === null) && (t.tag === 30 && o ? e.flags |= t.flags & 32 : tu(e, t.child, n, r, i, a, o) && (s = !0));
			t = t.sibling;
		}
		return s;
	}
	function nu(e, t) {
		for (e = e.child; e !== null;) {
			if (e.tag === 30) {
				var n = e.memoizedProps, r = e.stateNode, i = pi(n, r), a = hi(n.default, n.update);
				if (t) {
					r = r.clones;
					var o = r === null ? null : r.map(kp);
				} else o = e.memoizedState, e.memoizedState = null;
				r = e;
				var s = e.child;
				Ul = 0, i = tu(r, s, i, i, a, o, !1), e.flags & 4 && i && (t || Nd(e, n.onUpdate));
			} else e.subtreeFlags & 33554432 && nu(e, t);
			e = e.sibling;
		}
	}
	var ru = !1, K = !1, iu = !1, au = !1, ou = typeof WeakSet == "function" ? WeakSet : Set, su = null, cu = !1, lu = !1, uu = !1, du = !1;
	function fu(e, t, n) {
		if (e = e.containerInfo, sp = gh, e = Ur(e), Wr(e)) {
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
		}, gh = !1, n = (n & 335544064) === n, su = t, t = n ? 9270 : 1024; su !== null;) {
			if (e = su, n && (r = e.deletions, r !== null)) for (a = 0; a < r.length; a++) n && Xl(r[a]);
			if (e.alternate === null && e.flags & 2) n && Bl(e), pu(n);
			else {
				if (e.tag === 22) {
					if (r = e.alternate, e.memoizedState !== null) {
						r !== null && r.memoizedState === null && n && Xl(r), pu(n);
						continue;
					}
					if (r !== null && r.memoizedState !== null) {
						n && Bl(e), pu(n);
						continue;
					}
				}
				r = e.child, (e.subtreeFlags & t) !== 0 && r !== null ? (r.return = e, su = r) : (n && Zl(e), pu(n));
			}
		}
		zl = null;
	}
	function pu(e) {
		for (; su !== null;) {
			var t = su, n = e, r = t.alternate, a = t.flags;
			switch (t.tag) {
				case 0:
				case 11:
				case 15: break;
				case 1:
					if (a & 1024 && r !== null) {
						n = void 0, a = r.memoizedProps, r = r.memoizedState;
						var o = t.stateNode;
						try {
							var s = bc(t.type, a);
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
					n && r !== null && (n = pi(r.memoizedProps, r.stateNode), a = t.memoizedProps, a = hi(a.default, a.update), a !== "none" && Wl(r, n, a, r.memoizedState = [], !0));
					break;
				default: if (a & 1024) throw Error(i(163));
			}
			if (r = t.sibling, r !== null) {
				r.return = t.return, su = r;
				break;
			}
			su = t.return;
		}
	}
	function mu(e, t, n) {
		var r = n.flags;
		switch (n.tag) {
			case 0:
			case 11:
			case 15:
				Pu(e, n), r & 4 && bl(5, n);
				break;
			case 1:
				if (Pu(e, n), r & 4) {
					if (e = n.stateNode, t === null) try {
						e.componentDidMount();
					} catch (e) {
						Z(n, n.return, e);
					}
					else {
						var i = bc(n.type, t.memoizedProps);
						t = t.memoizedState;
						try {
							e.componentDidUpdate(i, t, e.__reactInternalSnapshotBeforeUpdate);
						} catch (e) {
							Z(n, n.return, e);
						}
					}
				}
				r & 64 && Sl(n), r & 512 && wl(n, n.return);
				break;
			case 3:
				if (Pu(e, n), r & 64 && (e = n.updateQueue, e !== null)) {
					if (t = null, n.child !== null) switch (n.child.tag) {
						case 27:
						case 5:
						case 1: t = n.child.stateNode;
					}
					try {
						xo(e, t);
					} catch (e) {
						Z(n, n.return, e);
					}
				}
				break;
			case 27: t === null && r & 4 && Ll(n);
			case 26:
			case 5:
				Pu(e, n), t === null && r & 4 && jl(n), r & 512 && wl(n, n.return);
				break;
			case 12:
				Pu(e, n);
				break;
			case 31:
				Pu(e, n), r & 4 && Cu(e, n);
				break;
			case 13:
				Pu(e, n), r & 4 && wu(e, n), r & 64 && (e = n.memoizedState, e !== null && (e = e.dehydrated, e !== null && (n = _f.bind(null, n), cm(e, n))));
				break;
			case 22:
				if (r = n.memoizedState !== null || ru, !r) {
					var a = t !== null && t.memoizedState !== null || K;
					t = ru, i = K, ru = r, (K = a) && !i ? (r = 2, n.subtreeFlags & 8772 && (r |= 1), Iu(e, n, r)) : Pu(e, n), ru = t, K = i;
				}
				break;
			case 30:
				Pu(e, n), r & 512 && wl(n, n.return);
				break;
			case 7: r & 512 && wl(n, n.return);
			default: Pu(e, n);
		}
	}
	function hu(e, t) {
		for (e = e.child; e !== null;) gu(e, t), e = e.sibling;
	}
	function gu(e, t) {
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
				_u(e, t);
				break;
			case 6:
				try {
					e.stateNode.nodeValue = t ? "" : e.memoizedProps, U = !0;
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
				e.memoizedState === null && hu(e, t);
				break;
			default: hu(e, t);
		}
	}
	function _u(e, t) {
		if (e.subtreeFlags & 67108864) for (e = e.child; e !== null;) {
			e: {
				var n = e, r = t;
				switch (n.tag) {
					case 4:
						gu(n, r);
						break e;
					case 22:
						n.memoizedState === null && _u(n, r);
						break e;
					default: _u(n, r);
				}
			}
			e = e.sibling;
		}
	}
	function vu(e) {
		var t = e.alternate;
		t !== null && (e.alternate = null, vu(t)), e.child = null, e.deletions = null, e.sibling = null, e.tag === 5 && (t = e.stateNode, t !== null && Dt(t)), e.stateNode = null, e.return = null, e.dependencies = null, e.memoizedProps = null, e.memoizedState = null, e.pendingProps = null, e.stateNode = null, e.updateQueue = null;
	}
	var yu = null, bu = !1;
	function xu(e, t, n) {
		for (n = n.child; n !== null;) Su(e, t, n), n = n.sibling;
	}
	function Su(e, t, n) {
		if (qe && typeof qe.onCommitFiberUnmount == "function") try {
			qe.onCommitFiberUnmount(Ke, n);
		} catch {}
		switch (n.tag) {
			case 26:
				K || Tl(n, t), xu(e, t, n), n.memoizedState ? n.memoizedState.count-- : n.stateNode && !K && (n = n.stateNode, n.parentNode.removeChild(n));
				break;
			case 27:
				K || Tl(n, t), Ol(n);
				var r = yu, i = bu;
				Sp(n.type) && (yu = n.stateNode, bu = !1), xu(e, t, n), gm(n.stateNode, n.type, n.memoizedProps), yu = r, bu = i;
				break;
			case 5: K || Tl(n, t), Ol(n);
			case 6:
				if (n.tag === 6 && Ol(n), r = yu, i = bu, yu = null, xu(e, t, n), yu = r, bu = i, yu !== null) {
					if (bu) try {
						(yu.nodeType === 9 ? yu.body : yu.nodeName === "HTML" ? yu.ownerDocument.body : yu).removeChild(n.stateNode), U = !0;
					} catch (e) {
						Z(n, t, e);
					}
					else try {
						yu.removeChild(n.stateNode), U = !0;
					} catch (e) {
						Z(n, t, e);
					}
				}
				break;
			case 18:
				yu !== null && (bu ? (e = yu, Cp(e.nodeType === 9 ? e.body : e.nodeName === "HTML" ? e.ownerDocument.body : e, n.stateNode), Hh(e)) : Cp(yu, n.stateNode));
				break;
			case 4:
				r = yu, i = bu, yu = n.stateNode.containerInfo, bu = !0, xu(e, t, n), yu = r, bu = i;
				break;
			case 0:
			case 11:
			case 14:
			case 15:
				xl(2, n, t), K || xl(4, n, t), xu(e, t, n);
				break;
			case 1:
				K || (Tl(n, t), r = n.stateNode, typeof r.componentWillUnmount == "function" && Cl(n, t, r)), xu(e, t, n);
				break;
			case 21:
				xu(e, t, n);
				break;
			case 22:
				K = (r = K) || n.memoizedState !== null, xu(e, t, n), K = r;
				break;
			case 30:
				Tl(n, t), xu(e, t, n);
				break;
			case 7:
				K || Tl(n, t), xu(e, t, n);
				break;
			default: xu(e, t, n);
		}
	}
	function Cu(e, t) {
		if (t.memoizedState === null && (e = t.alternate, e !== null && (e = e.memoizedState, e !== null))) {
			e = e.dehydrated;
			try {
				Hh(e);
			} catch (e) {
				Z(t, t.return, e);
			}
		}
	}
	function wu(e, t) {
		if (t.memoizedState === null && (e = t.alternate, e !== null && (e = e.memoizedState, e !== null && (e = e.dehydrated, e !== null)))) try {
			Hh(e);
		} catch (e) {
			Z(t, t.return, e);
		}
	}
	function Tu(e) {
		switch (e.tag) {
			case 31:
			case 13:
			case 19:
				var t = e.stateNode;
				return t === null && (t = e.stateNode = new ou()), t;
			case 22: return e = e.stateNode, t = e._retryCache, t === null && (t = e._retryCache = new ou()), t;
			default: throw Error(i(435, e.tag));
		}
	}
	function Eu(e, t) {
		var n = Tu(e);
		t.forEach(function(t) {
			if (!n.has(t)) {
				n.add(t);
				var r = vf.bind(null, e, t);
				t.then(r, r);
			}
		});
	}
	function Du(e, t, n) {
		var r = t.deletions;
		if (r !== null) for (var a = 0; a < r.length; a++) {
			var o = r[a], s = e, c = t, l = c;
			e: for (; l !== null;) {
				switch (l.tag) {
					case 27:
						if (Sp(l.type)) {
							yu = l.stateNode, bu = !1;
							break e;
						}
						break;
					case 5:
						yu = l.stateNode, bu = !1;
						break e;
					case 3:
					case 4:
						yu = l.stateNode.containerInfo, bu = !0;
						break e;
				}
				l = l.return;
			}
			if (yu === null) throw Error(i(160));
			Su(s, c, o), yu = null, bu = !1, s = o.alternate, s !== null && (s.return = null), o.return = null;
		}
		if (t.subtreeFlags & 13886) for (t = t.child; t !== null;) ku(t, e, n), t = t.sibling;
	}
	var Ou = null;
	function ku(e, t, n) {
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
				Du(t, e, n), Au(e), a & 4 && (xl(3, e, e.return), bl(3, e), xl(5, e, e.return));
				break;
			case 1:
				Du(t, e, n), Au(e), a & 512 && (K || r === null || Tl(r, r.return)), a & 64 && ru && (e = e.updateQueue, e !== null && (t = e.callbacks, t !== null && (n = e.shared.hiddenCallbacks, e.shared.hiddenCallbacks = n === null ? t : n.concat(t))));
				break;
			case 26:
				if (o = Ou, Du(t, e, n), Au(e), a & 512 && (K || r === null || Tl(r, r.return)), a & 4) {
					if (a = r === null ? null : r.memoizedState, n = e.memoizedState, r === null) {
						if (n === null) {
							if (e.stateNode === null) {
								if (ru) e.stateNode = fp(e.type, e.memoizedProps, t.containerInfo, e);
								else {
									e: {
										t = e.type, n = e.memoizedProps, a = o.ownerDocument || o;
										t: switch (t) {
											case "title":
												r = a.getElementsByTagName("title")[0], (!r || r[Tt] || r[vt] || r.namespaceURI === "http://www.w3.org/2000/svg" || r.hasAttribute("itemprop")) && (r = a.createElement(t), a.head.insertBefore(r, a.querySelector("head > title"))), np(r, t, n), r[vt] = e, Mt(r), t = r;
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
										r[vt] = e, Mt(r), t = r;
									}
									e.stateNode = t;
								}
							} else ru || Km(o, e.type, e.stateNode);
						} else e.stateNode = Bm(o, n, e.memoizedProps);
					} else a === n ? n === null && e.stateNode !== null && Ml(e, e.memoizedProps, r.memoizedProps) : (a === null ? (t = r.stateNode, t === null || K || t.parentNode.removeChild(t)) : a.count--, n === null ? ru || Km(o, e.type, e.stateNode) : Bm(o, n, e.memoizedProps));
				}
				break;
			case 27:
				Du(t, e, n), Au(e), a & 512 && (K || r === null || Tl(r, r.return)), r !== null && a & 4 && Ml(e, e.memoizedProps, r.memoizedProps);
				break;
			case 5:
				if (o = iu, iu = !1, Du(t, e, n), iu = o, Au(e), a & 512 && (K || r === null || Tl(r, r.return)), e.flags & 32) {
					t = e.stateNode;
					try {
						on(t, ""), U = !0;
					} catch (t) {
						Z(e, e.return, t);
					}
				}
				a & 4 && e.stateNode != null && (t = e.memoizedProps, Ml(e, t, r === null ? t : r.memoizedProps)), a & 1024 && (au = !0);
				break;
			case 6:
				if (Du(t, e, n), Au(e), a & 4) {
					if (e.stateNode === null) throw Error(i(162));
					t = e.memoizedProps, n = e.stateNode;
					try {
						n.nodeValue = t, U = !0;
					} catch (t) {
						Z(e, e.return, t);
					}
				}
				break;
			case 3:
				if (U = !1, Wm = null, o = Ou, Ou = bm(t.containerInfo), Du(t, e, n), Ou = o, Au(e), a & 4 && r !== null && r.memoizedState.isDehydrated) try {
					Hh(t.containerInfo);
				} catch (t) {
					Z(e, e.return, t);
				}
				au && (au = !1, ju(e)), U = !1;
				break;
			case 4:
				a = iu, iu = ru, r = Ht(), o = Ou, Ou = bm(e.stateNode.containerInfo), Du(t, e, n), Au(e), Ou = o, U && lu && (uu = !0), U = r, iu = a;
				break;
			case 12:
				Du(t, e, n), Au(e);
				break;
			case 31:
				Du(t, e, n), Au(e), a & 4 && (t = e.updateQueue, t !== null && (e.updateQueue = null, Eu(e, t)));
				break;
			case 13:
				Du(t, e, n), Au(e), e.child.flags & 8192 && e.memoizedState !== null != (r !== null && r.memoizedState !== null) && (md = Le()), a & 4 && (t = e.updateQueue, t !== null && (e.updateQueue = null, Eu(e, t)));
				break;
			case 22:
				o = e.memoizedState !== null, s = r !== null && r.memoizedState !== null;
				var c = ru, l = K, u = iu;
				ru = c || o, iu = u || o, K = l || s, Du(t, e, n), K = l, iu = u, ru = c, Au(e), a & 8192 && (t = e.stateNode, t._visibility = o ? t._visibility & -2 : t._visibility | 1, !o || r === null || s || ru || K || (t = s || K, n = ru, r = K, ru = o || ru, K = t, Fu(e, 2), ru = n, K = r), !o && iu || hu(e, o)), a & 4 && (t = e.updateQueue, t !== null && (n = t.retryQueue, n !== null && (t.retryQueue = null, Eu(e, n))));
				break;
			case 19:
				Du(t, e, n), Au(e), a & 4 && (t = e.updateQueue, t !== null && (e.updateQueue = null, Eu(e, t)));
				break;
			case 30:
				a & 512 && (K || r === null || Tl(r, r.return)), a = Ht(), o = lu, s = (n & 335544064) === n, c = e.memoizedProps, lu = s && hi(c.default, c.update) !== "none", Du(t, e, n), Au(e), s && r !== null && U && (e.flags |= 4), lu = o, U = a;
				break;
			case 21: break;
			case 7: a & 512 && (K || r === null || Tl(r, r.return)), r && r.stateNode !== null && (r.stateNode._fragmentFiber = e);
			default: Du(t, e, n), Au(e);
		}
	}
	function Au(e) {
		var t = e.flags;
		if (t & 2) {
			try {
				for (var n, r = e.return; r !== null;) {
					if (Nl(r)) {
						n = r;
						break;
					}
					r = r.return;
				}
				r = null;
				for (var a = e.return; a !== null;) {
					if (Al(a)) {
						var o = a.stateNode;
						r === null ? r = [o] : r.push(o);
					}
					if (kl(a)) break;
					a = a.return;
				}
				var s = r;
				if (n == null) throw Error(i(160));
				switch (n.tag) {
					case 27:
						var c = n.stateNode;
						Il(e, Pl(e), c, s);
						break;
					case 5:
						var l = n.stateNode;
						n.flags & 32 && (on(l, ""), n.flags &= -33), Il(e, Pl(e), l, s);
						break;
					case 3:
					case 4:
						var u = n.stateNode.containerInfo;
						Fl(e, Pl(e), u, s);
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
	function ju(e) {
		if (e.subtreeFlags & 1024) for (e = e.child; e !== null;) {
			var t = e;
			ju(t), t.tag === 5 && t.flags & 1024 && (t = t.stateNode, gh = !0, t.reset(), gh = !1), e = e.sibling;
		}
	}
	function Mu(e, t) {
		if (t.subtreeFlags & 9270) for (t = t.child; t !== null;) Nu(t, e), t = t.sibling;
		else nu(t, !1);
	}
	function Nu(e, t) {
		var n = e.alternate;
		if (n === null) Jl(e, !1);
		else switch (e.tag) {
			case 3:
				if (du = cu = !1, Hl(), Mu(t, e), !cu && !uu) {
					if (e = Vl, e !== null) for (var r = 0; r < e.length; r += 3) {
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
					})), du = !0;
				}
				Vl = null;
				break;
			case 5:
				Mu(t, e);
				break;
			case 4:
				r = cu, cu = !1, Mu(t, e), cu && (uu = !0), cu = r;
				break;
			case 22:
				e.memoizedState === null && (n.memoizedState === null ? Mu(t, e) : Jl(e, !1));
				break;
			case 30:
				r = cu, i = Hl(), cu = !1, Mu(t, e), cu && (e.flags |= 4);
				var a = e.memoizedProps, o = e.stateNode;
				t = pi(a, o), o = pi(n.memoizedProps, o);
				var s = hi(a.default, a.update);
				s === "none" ? t = !1 : (a = n.memoizedState, n.memoizedState = null, n = e.child, Ul = 0, t = tu(e, n, t, o, s, a, !0), Ul !== (a === null ? 0 : a.length) && (e.flags |= 32)), e.flags & 4 && t ? (Nd(e, e.memoizedProps.onUpdate), Vl = i) : i !== null && (i.push.apply(i, Vl), Vl = i), cu = e.flags & 32 ? !0 : r;
				break;
			default: Mu(t, e);
		}
	}
	function Pu(e, t) {
		if (t.subtreeFlags & 8772) for (t = t.child; t !== null;) mu(e, t.alternate, t), t = t.sibling;
	}
	function Fu(e, t) {
		for (e = e.child; e !== null;) {
			var n = e, r = t;
			switch (n.tag) {
				case 0:
				case 11:
				case 14:
				case 15:
					xl(4, n, n.return), Fu(n, r);
					break;
				case 1:
					Tl(n, n.return);
					var i = n.stateNode;
					typeof i.componentWillUnmount == "function" && Cl(n, n.return, i), Fu(n, r);
					break;
				case 27: r & 2 && gm(n.stateNode, n.type, n.memoizedProps);
				case 5:
					Tl(n, n.return), n.tag !== 5 && n.tag !== 27 || Ol(n), Fu(n, r);
					break;
				case 6:
					Ol(n);
					break;
				case 26:
					Tl(n, n.return), i = n.stateNode, n.memoizedState !== null || i === null || K || i.parentNode.removeChild(i), Fu(n, r);
					break;
				case 22:
					n.memoizedState === null && Fu(n, r);
					break;
				case 30:
					Tl(n, n.return), Fu(n, r);
					break;
				case 7: Tl(n, n.return);
				default: Fu(n, r);
			}
			e = e.sibling;
		}
	}
	function Iu(e, t, n) {
		for (n = t.subtreeFlags & 8772 ? n : n & -2, t = t.child; t !== null;) {
			var r = t.alternate, i = e, a = t, o = a.flags, s = !!(n & 1);
			switch (a.tag) {
				case 0:
				case 11:
				case 15:
					Iu(i, a, n), bl(4, a);
					break;
				case 1:
					if (Iu(i, a, n), r = a, i = r.stateNode, typeof i.componentDidMount == "function") try {
						i.componentDidMount();
					} catch (e) {
						Z(r, r.return, e);
					}
					if (r = a, i = r.updateQueue, i !== null) {
						var c = r.stateNode;
						try {
							var l = i.shared.hiddenCallbacks;
							if (l !== null) for (i.shared.hiddenCallbacks = null, i = 0; i < l.length; i++) bo(l[i], c);
						} catch (e) {
							Z(r, r.return, e);
						}
					}
					s && o & 64 && Sl(a), wl(a, a.return);
					break;
				case 27: n & 2 && Ll(a);
				case 5:
					a.tag !== 5 && a.tag !== 27 || Dl(a), Iu(i, a, n), s && r === null && o & 4 && jl(a), wl(a, a.return);
					break;
				case 6:
					Dl(a);
					break;
				case 26:
					c = a.stateNode, a.memoizedState !== null || c === null || ru || Km(bm(c.ownerDocument), a.type, c), Iu(i, a, n), s && r === null && o & 4 && jl(a), wl(a, a.return);
					break;
				case 12:
					Iu(i, a, n);
					break;
				case 31:
					Iu(i, a, n), s && o & 4 && Cu(i, a);
					break;
				case 13:
					Iu(i, a, n), s && o & 4 && wu(i, a);
					break;
				case 22:
					a.memoizedState === null && Iu(i, a, n), wl(a, a.return);
					break;
				case 30:
					Iu(i, a, n), wl(a, a.return);
					break;
				case 7: wl(a, a.return);
				default: Iu(i, a, n);
			}
			t = t.sibling;
		}
	}
	function Lu(e, t) {
		var n = null;
		e !== null && e.memoizedState !== null && e.memoizedState.cachePool !== null && (n = e.memoizedState.cachePool.pool), e = null, t.memoizedState !== null && t.memoizedState.cachePool !== null && (e = t.memoizedState.cachePool.pool), e !== n && (e != null && e.refCount++, n != null && ka(n));
	}
	function Ru(e, t) {
		e = null, t.alternate !== null && (e = t.alternate.memoizedState.cache), t = t.memoizedState.cache, t !== e && (t.refCount++, e != null && ka(e));
	}
	function zu(e, t, n, r) {
		var i = (n & 335544064) === n;
		if (t.subtreeFlags & (i ? 10262 : 10256)) for (t = t.child; t !== null;) Bu(e, t, n, r), t = t.sibling;
		else i && eu(t);
	}
	function Bu(e, t, n, r) {
		var i = (n & 335544064) === n;
		i && t.alternate === null && t.return !== null && t.return.alternate !== null && $l(t);
		var a = t.flags;
		switch (t.tag) {
			case 0:
			case 11:
			case 15:
				zu(e, t, n, r), a & 2048 && bl(9, t);
				break;
			case 1:
				zu(e, t, n, r);
				break;
			case 3:
				zu(e, t, n, r), i && du && (e = e.containerInfo, e = e.nodeType === 9 ? e.body : e.nodeName === "HTML" ? e.ownerDocument.body : e, e.style.viewTransitionName === "root" && (e.style.viewTransitionName = ""), e = e.ownerDocument.documentElement, e !== null && e.style.viewTransitionName === "none" && (e.style.viewTransitionName = "")), a & 2048 && (a = null, t.alternate !== null && (a = t.alternate.memoizedState.cache), t = t.memoizedState.cache, t !== a && (t.refCount++, a != null && ka(a)));
				break;
			case 12:
				if (a & 2048) {
					zu(e, t, n, r), a = t.stateNode;
					try {
						var o = t.memoizedProps, s = o.id, c = o.onPostCommit;
						typeof c == "function" && c(s, t.alternate === null ? "mount" : "update", a.passiveEffectDuration, -0);
					} catch (e) {
						Z(t, t.return, e);
					}
				} else zu(e, t, n, r);
				break;
			case 31:
			case 13:
				zu(e, t, n, r);
				break;
			case 23: break;
			case 22:
				o = t.stateNode, s = t.alternate, t.memoizedState === null ? (i && s !== null && s.memoizedState !== null && $l(t), o._visibility & 2 ? zu(e, t, n, r) : (o._visibility |= 2, Vu(e, t, n, r, !!(t.subtreeFlags & 10256) || !1))) : (i && s !== null && s.memoizedState === null && $l(s), o._visibility & 2 ? zu(e, t, n, r) : Hu(e, t)), a & 2048 && Lu(s, t);
				break;
			case 24:
				zu(e, t, n, r), a & 2048 && Ru(t.alternate, t);
				break;
			case 30:
				i && (a = t.alternate, a !== null && (Kl(a.child, !0), Kl(t.child, !0))), zu(e, t, n, r);
				break;
			default: zu(e, t, n, r);
		}
	}
	function Vu(e, t, n, r, i) {
		for (i &&= !!(t.subtreeFlags & 10256) || !1, t = t.child; t !== null;) {
			var a = e, o = t, s = n, c = r, l = o.flags;
			switch (o.tag) {
				case 0:
				case 11:
				case 15:
					Vu(a, o, s, c, i), bl(8, o);
					break;
				case 23: break;
				case 22:
					var u = o.stateNode;
					o.memoizedState === null ? (u._visibility |= 2, Vu(a, o, s, c, i)) : u._visibility & 2 ? Vu(a, o, s, c, i) : Hu(a, o), i && l & 2048 && Lu(o.alternate, o);
					break;
				case 24:
					Vu(a, o, s, c, i), i && l & 2048 && Ru(o.alternate, o);
					break;
				default: Vu(a, o, s, c, i);
			}
			t = t.sibling;
		}
	}
	function Hu(e, t) {
		if (t.subtreeFlags & 10256) for (t = t.child; t !== null;) {
			var n = e, r = t, i = r.flags;
			switch (r.tag) {
				case 22:
					Hu(n, r), i & 2048 && Lu(r.alternate, r);
					break;
				case 24:
					Hu(n, r), i & 2048 && Ru(r.alternate, r);
					break;
				default: Hu(n, r);
			}
			t = t.sibling;
		}
	}
	var Uu = 8192;
	function Wu(e, t, n) {
		if (e.subtreeFlags & Uu) for (e = e.child; e !== null;) Gu(e, t, n), e = e.sibling;
	}
	function Gu(e, t, n) {
		switch (e.tag) {
			case 26:
				Wu(e, t, n), e.flags & Uu && (e.memoizedState === null ? (e = e.stateNode, (t & 335544128) === t && Zm(n, e)) : Qm(n, Ou, e.memoizedState, e.memoizedProps));
				break;
			case 5:
				Wu(e, t, n), e.flags & Uu && (e = e.stateNode, (t & 335544128) === t && Zm(n, e));
				break;
			case 3:
			case 4:
				var r = Ou;
				Ou = bm(e.stateNode.containerInfo), Wu(e, t, n), Ou = r;
				break;
			case 22:
				e.memoizedState === null && (r = e.alternate, r !== null && r.memoizedState !== null ? (r = Uu, Uu = 16777216, Wu(e, t, n), Uu = r) : Wu(e, t, n));
				break;
			case 30:
				if ((e.flags & Uu) !== 0 && (r = e.memoizedProps.name, r != null && r !== "auto")) {
					var i = e.stateNode;
					i.paired = null, zl === null && (zl = /* @__PURE__ */ new Map()), zl.set(r, i);
				}
				Wu(e, t, n);
				break;
			default: Wu(e, t, n);
		}
	}
	function Ku(e) {
		var t = e.alternate;
		if (t !== null && (e = t.child, e !== null)) {
			t.child = null;
			do
				t = e.sibling, e.sibling = null, e = t;
			while (e !== null);
		}
	}
	function qu(e) {
		var t = e.deletions;
		if (e.flags & 16) {
			if (t !== null) for (var n = 0; n < t.length; n++) {
				var r = t[n];
				su = r, Xu(r, e);
			}
			Ku(e);
		}
		if (e.subtreeFlags & 10256) for (e = e.child; e !== null;) Ju(e), e = e.sibling;
	}
	function Ju(e) {
		switch (e.tag) {
			case 0:
			case 11:
			case 15:
				qu(e), e.flags & 2048 && xl(9, e, e.return);
				break;
			case 3:
			case 12:
				qu(e);
				break;
			case 22:
				var t = e.stateNode;
				e.memoizedState !== null && t._visibility & 2 && (e.return === null || e.return.tag !== 13) ? (t._visibility &= -3, Yu(e)) : qu(e);
				break;
			default: qu(e);
		}
	}
	function Yu(e) {
		var t = e.deletions;
		if (e.flags & 16) {
			if (t !== null) for (var n = 0; n < t.length; n++) {
				var r = t[n];
				su = r, Xu(r, e);
			}
			Ku(e);
		}
		for (e = e.child; e !== null;) {
			switch (t = e, t.tag) {
				case 0:
				case 11:
				case 15:
					xl(8, t, t.return), Yu(t);
					break;
				case 22:
					n = t.stateNode, n._visibility & 2 && (n._visibility &= -3, Yu(t));
					break;
				default: Yu(t);
			}
			e = e.sibling;
		}
	}
	function Xu(e, t) {
		for (; su !== null;) {
			var n = su;
			switch (n.tag) {
				case 0:
				case 11:
				case 15:
					xl(8, n, t);
					break;
				case 23:
				case 22:
					if (n.memoizedState !== null && n.memoizedState.cachePool !== null) {
						var r = n.memoizedState.cachePool.pool;
						r != null && r.refCount++;
					}
					break;
				case 24: ka(n.memoizedState.cache);
			}
			if (r = n.child, r !== null) r.return = n, su = r;
			else for (n = e; su !== null;) {
				r = su;
				var i = r.sibling, a = r.return;
				if (vu(r), r === n) {
					su = null;
					break;
				}
				if (i !== null) {
					i.return = a, su = i;
					break;
				}
				su = a;
			}
		}
	}
	var Zu = {
		getCacheForType: function(e) {
			var t = xa(Da), n = t.data.get(e);
			return n === void 0 && (n = e(), t.data.set(e, n)), n;
		},
		cacheSignal: function() {
			return xa(Da).controller.signal;
		}
	}, Qu = typeof WeakMap == "function" ? WeakMap : Map, q = 0, $u = null, J = null, Y = 0, X = 0, ed = null, td = !1, nd = !1, rd = !1, id = 0, ad = 0, od = 0, sd = 0, cd = 0, ld = 0, ud = 0, dd = null, fd = null, pd = !1, md = 0, hd = 0, gd = 1e400, _d = null, vd = null, yd = 0, bd = null, xd = null, Sd = 0, Cd = 0, wd = null, Td = null, Ed = null, Dd = null, Od = null, kd = 0, Ad = null;
	function jd() {
		return q & 2 && Y !== 0 ? Y & -Y : I.T === null ? ht() : Pf();
	}
	function Md() {
		if (ld === 0) {
			if (!(Y & 536870912) || W) {
				var e = $e;
				$e <<= 1, !($e & 3932160) && ($e = 262144), ld = e;
			} else ld = 536870912;
		}
		return e = Do.current, e !== null && (e.flags |= 32), ld;
	}
	function Nd(e, t) {
		if (t != null) {
			var n = e.stateNode, r = n.ref;
			r === null && (r = n.ref = Pp(pi(e.memoizedProps, n))), Dd === null && (Dd = []), Dd.push(t.bind(null, r));
		}
	}
	function Pd(e, t, n) {
		(e === $u && (X === 2 || X === 9) || e.cancelPendingCommit !== null) && (Vd(e, 0), Rd(e, Y, ld, !1)), ct(e, n), q & 2 && e === $u || (e === $u && (!(q & 2) && (sd |= n), ad === 4 && Rd(e, Y, ld, !1)), Ef(e));
	}
	function Fd(e, t, n) {
		if (q & 6) throw Error(i(327));
		var r = !n && !(t & 127) && (t & e.expiredLanes) === 0 || rt(e, t), a = r ? Yd(e, t) : qd(e, t, !0), o = r;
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
					if ((t & 62914560) === t && (a = md + 300 - Le(), 10 < a)) {
						if (Rd(r, t, ld, !td), nt(r, 0, !0) !== 0) break e;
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
			unsuspend: mn
		}, zl = null, Gu(t, a, d), h && (m = d, h = e.containerInfo, h = (h.nodeType === 9 ? h : h.ownerDocument).__reactViewTransition, h != null && (m.count++, m.waitingForViewTransition = !0, m = nh.bind(m), h.finished.then(m, m))), m = (a & 62914560) === a ? md - Le() : (a & 4194048) === a ? hd - Le() : 0, m = eh(d, m), m !== null) ? (Sd = a, e.cancelPendingCommit = m(nf.bind(null, e, t, a, n, r, i, o, s, c, l, u, d, null, f, p)), Rd(e, a, o, !l)) : nf(e, t, a, n, r, i, o, s, c, l, u, d);
	}
	function Ld(e) {
		for (var t = e;;) {
			var n = t.tag;
			if ((n === 0 || n === 11 || n === 15) && t.flags & 16384 && (n = t.updateQueue, n !== null && (n = n.stores, n !== null))) for (var r = 0; r < n.length; r++) {
				var i = n[r], a = i.getSnapshot;
				i = i.value;
				try {
					if (!Lr(a(), i)) return !1;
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
		t = it(e, t), t &= ~cd, t &= ~sd, e.suspendedLanes |= t, e.pingedLanes &= ~t, r && (e.warmLanes |= t), r = e.expirationTimes;
		for (var i = t; 0 < i;) {
			var a = 31 - Je(i), o = 1 << a;
			r[a] = -1, i &= ~o;
		}
		n !== 0 && ut(e, n, t);
	}
	function zd() {
		return q & 6 ? !0 : (Df(0, !1), !1);
	}
	function Bd() {
		if (J !== null) {
			if (X === 0) var e = J.return;
			else e = J, pa = fa = null, ns(e), to = null, no = 0, e = J;
			for (; e !== null;) yl(e.alternate, e), e = e.return;
			J = null;
		}
	}
	function Vd(e, t) {
		var n = e.timeoutHandle;
		return n !== -1 && (e.timeoutHandle = -1, _p(n)), n = e.cancelPendingCommit, n !== null && (e.cancelPendingCommit = null, n()), Sd = 0, Bd(), $u = e, J = n = Ai(e.current, null), Y = t, X = 0, ed = null, td = !1, nd = rt(e, t), rd = !1, ud = ld = cd = sd = od = ad = 0, fd = dd = null, pd = !1, id = it(e, t), bi(), n;
	}
	function Hd(e, t) {
		G = null, I.H = fc, t === Ga || t === qa ? (t = $a(), X = 3) : t === Ka ? (t = $a(), X = 4) : X = t === Ac ? 8 : typeof t == "object" && t && typeof t.then == "function" ? 6 : 1, ed = t, J === null && (ad = 1, wc(e, Ri(t, e.current)));
	}
	function Ud() {
		var e = Do.current;
		return e === null ? !0 : (Y & 4194048) === Y ? Oo === null : (Y & 62914560) === Y || Y & 536870912 ? e === Oo : !1;
	}
	function Wd() {
		var e = I.H;
		return I.H = fc, e === null ? fc : e;
	}
	function Gd() {
		var e = I.A;
		return I.A = Zu, e;
	}
	function Kd() {
		ad = 4, td || (Y & 4194048) !== Y && Do.current !== null || (nd = !0), !(od & 0x7ffffff) && !(sd & 0x7ffffff) || $u === null || Rd($u, Y, ld, !1);
	}
	function qd(e, t, n) {
		var r = q;
		q |= 2;
		var i = Wd(), a = Gd();
		($u !== e || Y !== t) && (_d = null, Vd(e, t)), t = !1;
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
							Do.current === null && (t = !0);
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
		return t && e.shellSuspendCounter++, pa = fa = null, q = r, I.H = i, I.A = a, J === null && ($u = null, Y = 0, bi()), o;
	}
	function Jd() {
		for (; J !== null;) Zd(J);
	}
	function Yd(e, t) {
		var n = q;
		q |= 2;
		var r = Wd(), a = Gd();
		$u !== e || Y !== t ? (_d = null, gd = Le() + 500, Vd(e, t)) : nd = rt(e, t);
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
							if (Ya(o)) {
								X = 0, ed = null, Qd(t);
								break;
							}
							t = function() {
								X !== 2 && X !== 9 || $u !== e || (X = 7), Ef(e);
							}, o.then(t, t);
							break e;
						case 3:
							X = 7;
							break e;
						case 4:
							X = 5;
							break e;
						case 7:
							Ya(o) ? (X = 0, ed = null, Qd(t)) : (X = 0, ed = null, $d(e, t, o, 7));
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
		return pa = fa = null, I.H = r, I.A = a, q = n, J === null ? ($u = null, Y = 0, bi(), ad) : 0;
	}
	function Xd() {
		for (; J !== null && !V();) Zd(J);
	}
	function Zd(e) {
		var t = ul(e.alternate, e, id);
		e.memoizedProps = e.pendingProps, t === null ? ef(e) : J = t;
	}
	function Qd(e) {
		var t = e, n = t.alternate;
		switch (t.tag) {
			case 15:
			case 0:
				t = Wc(n, t, t.pendingProps, t.type, void 0, Y);
				break;
			case 11:
				t = Wc(n, t, t.pendingProps, t.type.render, t.ref, Y);
				break;
			case 5:
				ns(t);
				var r = t;
				r === $i && (W ? (oa(r), r.tag === 5 && r.stateNode != null && (ea = r.stateNode)) : (oa(r), W = !0));
			default: yl(n, t), t = J = ji(t, id), t = ul(n, t, id);
		}
		e.memoizedProps = e.pendingProps, t === null ? ef(e) : J = t;
	}
	function $d(e, t, n, r) {
		pa = fa = null, ns(t), to = null, no = 0;
		var i = t.return;
		try {
			if (kc(e, i, t, n, Y)) {
				ad = 1, wc(e, Ri(n, e.current)), J = null;
				return;
			}
		} catch (t) {
			if (i !== null) throw J = i, t;
			ad = 1, wc(e, Ri(n, e.current)), J = null;
			return;
		}
		t.flags & 32768 ? (W || r === 1 ? e = !0 : nd || Y & 536870912 ? e = !1 : (td = e = !0, (r === 2 || r === 9 || r === 3 || r === 6) && (r = Do.current, r !== null && r.tag === 13 && (r.flags |= 16384))), tf(t, e)) : ef(t);
	}
	function ef(e) {
		var t = e;
		do {
			if (t.flags & 32768) {
				tf(t, td);
				return;
			}
			e = t.return;
			var n = _l(t.alternate, t, id);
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
			var n = vl(e.alternate, e);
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
		if (q & 6) throw Error(i(327));
		if (t !== null) {
			if (t === e.current) throw Error(i(177));
			e === $u && (J = $u = null, Y = 0), xd = t, bd = e, Sd = n, wd = a, Td = r, rf(e, t, n, s, c, l, f);
		}
	}
	function rf(e, t, n, r, i, a, o) {
		var s = t.lanes | t.childLanes;
		if (Cd = s, s |= yi, lt(e, n, s, r, i, a), Dd = null, (n & 335544064) === n ? (Od = Ma(e), r = 10262) : (Od = null, r = 10256), (t.subtreeFlags & r) !== 0 || (t.flags & r) !== 0 ? (e.callbackNode = null, e.callbackPriority = 0, yf(Ve, function() {
			return ff(), null;
		})) : (e.callbackNode = null, e.callbackPriority = 0), Rl = !1, r = !!(t.flags & 13878), t.subtreeFlags & 13878 || r) {
			r = I.T, I.T = null, i = L.p, L.p = 2, a = q, q |= 4;
			try {
				fu(e, t, n);
			} finally {
				q = a, L.p = i, I.T = r;
			}
		}
		yd = 1, Rl ? Ed = Mp(o, e.containerInfo, Od, sf, cf, of, lf, ff, af, null, null) : (sf(), cf(), lf());
	}
	function af(e) {
		yd !== 0 && (0, bd.onRecoverableError)(e, { componentStack: null });
	}
	function of() {
		yd === 3 && (yd = 0, Nu(xd, bd), yd = 4);
	}
	function sf() {
		if (yd === 1) {
			yd = 0;
			var e = bd, t = xd, n = Sd, r = !!(t.flags & 13878);
			if (t.subtreeFlags & 13878 || r) {
				r = I.T, I.T = null;
				var i = L.p;
				L.p = 2;
				var a = q;
				q |= 4;
				try {
					lu = uu = !1, ku(t, e, n), n = cp;
					var o = Ur(e.containerInfo), s = n.focusedElem, c = n.selectionRange;
					if (o !== s && s && s.ownerDocument && Hr(s.ownerDocument.documentElement, s)) {
						if (c !== null && Wr(s)) {
							var l = c.start, u = c.end;
							if (u === void 0 && (u = l), "selectionStart" in s) s.selectionStart = l, s.selectionEnd = Math.min(u, s.value.length);
							else {
								var d = s.ownerDocument || document, f = d && d.defaultView || window;
								if (f.getSelection) {
									var p = f.getSelection(), m = s.textContent.length, h = Math.min(c.start, m), g = c.end === void 0 ? h : Math.min(c.end, m);
									!p.extend && h > g && (o = g, g = h, h = o);
									var _ = Vr(s, h), v = Vr(s, g);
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
					q = a, L.p = i, I.T = r;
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
				n = I.T, I.T = null;
				var r = L.p;
				L.p = 2;
				var i = q;
				q |= 4;
				try {
					mu(e, t.alternate, t);
				} finally {
					q = i, L.p = r, I.T = n;
				}
			}
			yd = 3;
		}
	}
	function lf() {
		if (yd === 4 || yd === 3) {
			yd = 0;
			var e = Ed;
			Ed = null, Ie();
			var t = bd, n = xd, r = Sd, i = Td, a = (r & 335544064) === r ? 10262 : 10256;
			if ((n.subtreeFlags & a) !== 0 || (n.flags & a) !== 0 ? yd = 5 : (yd = 0, xd = bd = null, uf(t, t.pendingLanes)), a = t.pendingLanes, a === 0 && (vd = null), mt(r), n = n.stateNode, qe && typeof qe.onCommitFiberRoot == "function") try {
				qe.onCommitFiberRoot(Ke, n, void 0, (n.current.flags & 128) == 128);
			} catch {}
			if (i !== null) {
				n = I.T, a = L.p, L.p = 2, I.T = null;
				try {
					for (var o = t.onRecoverableError, s = 0; s < i.length; s++) {
						var c = i[s];
						o(c.value, { componentStack: c.stack });
					}
				} finally {
					I.T = n, L.p = a;
				}
			}
			if (i = Dd, o = Od, Od = null, i !== null && (Dd = null, o === null && (o = []), e !== null)) for (c = 0; c < i.length; c++) n = (0, i[c])(o), n !== void 0 && e.finished.finally(n);
			Sd & 3 && df(), Ef(t), a = t.pendingLanes, r & 261930 && a & 42 ? t === Ad ? kd++ : (kd = 0, Ad = t) : (kd = 0, Ad = null), Df(0, !1);
		}
	}
	function uf(e, t) {
		(e.pooledCacheLanes &= t) === 0 && (t = e.pooledCache, t != null && (e.pooledCache = null, ka(t)));
	}
	function df() {
		return Ed !== null && (Ed.skipTransition(), Ed = null), sf(), cf(), lf(), ff();
	}
	function ff() {
		if (yd !== 5) return !1;
		var e = bd, t = Cd;
		Cd = 0;
		var n = mt(Sd), r = I.T, a = L.p;
		try {
			L.p = 32 > n ? 32 : n, I.T = null, n = wd, wd = null;
			var o = bd, s = Sd;
			if (yd = 0, xd = bd = null, Sd = 0, q & 6) throw Error(i(331));
			var c = q;
			if (q |= 4, Ju(o.current), Bu(o, o.current, s, n), q = c, Df(0, !1), qe && typeof qe.onPostCommitFiberRoot == "function") try {
				qe.onPostCommitFiberRoot(Ke, o);
			} catch {}
			return !0;
		} finally {
			L.p = a, I.T = r, uf(e, t);
		}
	}
	function pf(e, t, n) {
		t = Ri(n, t), t = Ec(e.stateNode, t, 2), e = mo(e, t, 2), e !== null && (ct(e, 2), Ef(e));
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
					e = Ri(n, e), n = Dc(2), r = mo(t, n, 2), r !== null && (Oc(n, r, t, e), ct(r, 2), Ef(r));
					break;
				}
			}
			t = t.return;
		}
	}
	function mf(e, t, n) {
		var r = e.pingCache;
		if (r === null) {
			r = e.pingCache = new Qu();
			var i = /* @__PURE__ */ new Set();
			r.set(t, i);
		} else i = r.get(t), i === void 0 && (i = /* @__PURE__ */ new Set(), r.set(t, i));
		i.has(n) || (rd = !0, i.add(n), e = hf.bind(null, e, t, n), t.then(e, e));
	}
	function hf(e, t, n) {
		var r = e.pingCache;
		r !== null && r.delete(t), e.pingedLanes |= e.suspendedLanes & n, e.warmLanes &= ~n, $u === e && (Y & n) === n && (ad === 4 || ad === 3 && (Y & 62914560) === Y && 300 > Le() - md ? q & 2 ? cd |= n : Vd(e, 0) : cd |= n, ud === Y && (ud = 0)), Ef(e);
	}
	function gf(e, t) {
		t === 0 && (t = ot()), e = Ci(e, t), e !== null && (ct(e, t), Ef(e));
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
		return Pe(e, t);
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
								a = (1 << 31 - Je(42 | e) + 1) - 1, a &= i & ~(o & ~s), a = a & 0xc000095 ? a & 0xc000095 | 1 : a ? a | 2 : 0;
							}
							a !== 0 && (n = !0, Mf(r, a));
						} else a = Y, a = nt(r, r === $u ? a : 0, r.cancelPendingCommit !== null || r.timeoutHandle !== -1), !(a & 3) || rt(r, a) || (n = !0, Mf(r, a));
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
		for (var t = Le(), n = null, r = bf; r !== null;) {
			var i = r.next, a = Af(r, t);
			a === 0 ? (r.next = null, n === null ? bf = i : n.next = i, i === null && (xf = n)) : (n = r, (e !== 0 || a & 3) && (Cf = !0)), r = i;
		}
		yd !== 0 && yd !== 5 || Df(e, !1), Tf !== 0 && (Tf = 0);
	}
	function Af(e, t) {
		for (var n = e.suspendedLanes, r = e.pingedLanes, i = e.expirationTimes, a = e.pendingLanes & -62914561; 0 < a;) {
			var o = 31 - Je(a), s = 1 << o, c = i[o];
			c === -1 ? ((s & n) === 0 || (s & r) !== 0) && (i[o] = at(s, t)) : c <= t && (e.expiredLanes |= s), a &= ~s;
		}
		if (t = $u, n = Y, n = nt(e, e === t ? n : 0, e.cancelPendingCommit !== null || e.timeoutHandle !== -1), r = e.callbackNode, n === 0 || e === t && (X === 2 || X === 9) || e.cancelPendingCommit !== null) return r !== null && r !== null && Fe(r), e.callbackNode = null, e.callbackPriority = 0;
		if (!(n & 3) || rt(e, n)) {
			if (t = n & -n, t === e.callbackPriority) return t;
			switch (r !== null && Fe(r), mt(n)) {
				case 2:
				case 8:
					n = Be;
					break;
				case 32:
					n = Ve;
					break;
				case 268435456:
					n = Ue;
					break;
				default: n = Ve;
			}
			return r = jf.bind(null, e), n = Pe(n, r), e.callbackPriority = t, e.callbackNode = n, t;
		}
		return r !== null && r !== null && Fe(r), e.callbackPriority = 2, e.callbackNode = null, 2;
	}
	function jf(e, t) {
		if (yd !== 0 && yd !== 5) return e.callbackNode = null, e.callbackPriority = 0, null;
		var n = e.callbackNode;
		if (df() && e.callbackNode !== n) return null;
		var r = Y;
		return r = nt(e, e === $u ? r : 0, e.cancelPendingCommit !== null || e.timeoutHandle !== -1), r === 0 ? null : (Fd(e, r, t), Af(e, Le()), e.callbackNode != null && e.callbackNode === n ? jf.bind(null, e) : null);
	}
	function Mf(e, t) {
		if (df()) return null;
		Fd(e, t, !0);
	}
	function Nf() {
		bp(function() {
			q & 6 ? Pe(ze, Of) : kf();
		});
	}
	function Pf() {
		if (Tf === 0) {
			var e = Fa;
			e === 0 && (e = Qe, Qe <<= 1, !(Qe & 261888) && (Qe = 256)), Tf = e;
		}
		return Tf;
	}
	function Ff(e) {
		return e == null || typeof e == "symbol" || typeof e == "boolean" ? null : typeof e == "function" ? e : pn(e);
	}
	function If(e, t, n, r, i) {
		if (t === "submit" && n && n.stateNode === i) {
			var a = Ff((i[yt] || null).action), o = r.submitter;
			o && (t = (t = o[yt] || null) ? Ff(t.formAction) : o.getAttribute("formAction"), t !== null && (a = t, o = null));
			var s = new Fn("action", "action", null, r, i);
			e.push({
				event: s,
				listeners: [{
					instance: null,
					listener: function() {
						if (r.defaultPrevented) {
							if (Tf !== 0) {
								var e = new FormData(i, o);
								Qs(n, {
									pending: !0,
									data: e,
									method: i.method,
									action: a
								}, null, e);
							}
						} else typeof a == "function" && (s.preventDefault(), e = new FormData(i, o), Qs(n, {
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
	for (var Lf = 0; Lf < ui.length; Lf++) {
		var Rf = ui[Lf];
		di(Rf.toLowerCase(), "on" + (Rf[0].toUpperCase() + Rf.slice(1)));
	}
	di(ni, "onAnimationEnd"), di(ri, "onAnimationIteration"), di(ii, "onAnimationStart"), di("dblclick", "onDoubleClick"), di("focusin", "onFocus"), di("focusout", "onBlur"), di(ai, "onTransitionRun"), di(oi, "onTransitionStart"), di(si, "onTransitionCancel"), di(ci, "onTransitionEnd"), Lt("onMouseEnter", ["mouseout", "mouseover"]), Lt("onMouseLeave", ["mouseout", "mouseover"]), Lt("onPointerEnter", ["pointerout", "pointerover"]), Lt("onPointerLeave", ["pointerout", "pointerover"]), It("onChange", "change click focusin focusout input keydown keyup selectionchange".split(" ")), It("onSelect", "focusout contextmenu dragend focusin keydown keyup mousedown mouseup selectionchange".split(" ")), It("onBeforeInput", [
		"compositionend",
		"keypress",
		"textInput",
		"paste"
	]), It("onCompositionEnd", "compositionend focusout keydown keypress keyup mousedown".split(" ")), It("onCompositionStart", "compositionstart focusout keydown keypress keyup mousedown".split(" ")), It("onCompositionUpdate", "compositionupdate focusout keydown keypress keyup mousedown".split(" "));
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
						gi(e);
					}
					i.currentTarget = null, a = c;
				}
				else for (o = 0; o < r.length; o++) {
					if (s = r[o], c = s.instance, l = s.currentTarget, s = s.listener, c !== a && i.isPropagationStopped()) break e;
					a = s, i.currentTarget = l;
					try {
						a(i);
					} catch (e) {
						gi(e);
					}
					i.currentTarget = null, a = c;
				}
			}
		}
	}
	function Q(e, t) {
		var n = t[xt];
		n === void 0 && (n = t[xt] = /* @__PURE__ */ new Set());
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
			e[Uf] = !0, Pt.forEach(function(t) {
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
		n = i.bind(null, t, n, e), i = void 0, !wn || t !== "touchstart" && t !== "touchmove" && t !== "wheel" || (i = !0), r ? i === void 0 ? e.addEventListener(t, n, !0) : e.addEventListener(t, n, {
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
					if (s = Ot(c), s === null) return;
					if (l = s.tag, l === 5 || l === 6 || l === 26 || l === 27) {
						r = a = s;
						continue e;
					}
					c = c.parentNode;
				}
			}
			r = r.return;
		}
		xn(function() {
			var r = a, i = gn(n), s = [];
			e: {
				var c = li.get(e);
				if (c !== void 0) {
					var l = Fn, u = e;
					switch (e) {
						case "keypress": if (An(n) === 0) break e;
						case "keydown":
						case "keyup":
							l = $n;
							break;
						case "focusin":
							u = "focus", l = Wn;
							break;
						case "focusout":
							u = "blur", l = Wn;
							break;
						case "beforeblur":
						case "afterblur":
							l = Wn;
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
							l = Hn;
							break;
						case "drag":
						case "dragend":
						case "dragenter":
						case "dragexit":
						case "dragleave":
						case "dragover":
						case "dragstart":
						case "drop":
							l = Un;
							break;
						case "touchcancel":
						case "touchend":
						case "touchmove":
						case "touchstart":
							l = nr;
							break;
						case ni:
						case ri:
						case ii:
							l = Gn;
							break;
						case ci:
							l = rr;
							break;
						case "scroll":
						case "scrollend":
							l = Ln;
							break;
						case "wheel":
							l = ir;
							break;
						case "copy":
						case "cut":
						case "paste":
							l = Kn;
							break;
						case "gotpointercapture":
						case "lostpointercapture":
						case "pointercancel":
						case "pointerdown":
						case "pointermove":
						case "pointerout":
						case "pointerover":
						case "pointerup":
							l = er;
							break;
						case "submit":
							l = tr;
							break;
						case "toggle":
						case "beforetoggle": l = ar;
					}
					var d = !!(t & 4), f = !d && (e === "scroll" || e === "scrollend"), p = d ? c === null ? null : c + "Capture" : c;
					d = [];
					for (var m = r, h; m !== null;) {
						var g = m;
						if (h = g.stateNode, g = g.tag, g !== 5 && g !== 26 && g !== 27 || h === null || p === null || (g = Sn(m, p), g != null && d.push(qf(m, g, h))), f) break;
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
					if (l = e === "mouseover" || e === "pointerover", c = e === "mouseout" || e === "pointerout", l && n !== hn && (u = n.relatedTarget || n.fromElement) && (Ot(u) || u[bt])) break e;
					(c || l) && (u = i.window === i ? i : (l = i.ownerDocument) ? l.defaultView || l.parentWindow : window, c ? (l = n.relatedTarget || n.toElement, c = r, l = l ? Ot(l) : null, l !== null && (f = o(l), d = l.tag, l !== f || d !== 5 && d !== 27 && d !== 6) && (l = null)) : (c = null, l = r), c !== l && (d = Hn, g = "onMouseLeave", p = "onMouseEnter", m = "mouse", (e === "pointerout" || e === "pointerover") && (d = er, g = "onPointerLeave", p = "onPointerEnter", m = "pointer"), f = c == null ? u : At(c), h = l == null ? u : At(l), u = new d(g, m + "leave", c, n, i), u.target = f, u.relatedTarget = h, g = null, Ot(i) === r && (d = new d(p, m + "enter", l, n, i), d.target = h, d.relatedTarget = f, g = d), f = g, d = c && l ? E(c, l, Yf) : null, c !== null && Xf(s, u, c, d, !1), l !== null && f !== null && Xf(s, f, l, d, !0)));
				}
				e: {
					if (c = r ? At(r) : window, l = c.nodeName && c.nodeName.toLowerCase(), l === "select" || l === "input" && c.type === "file") var _ = Tr;
					else if (yr(c)) {
						if (Er) _ = Fr;
						else {
							_ = Nr;
							var v = Mr;
						}
					} else l = c.nodeName, !l || l.toLowerCase() !== "input" || c.type !== "checkbox" && c.type !== "radio" ? r && un(r.elementType) && (_ = Tr) : _ = Pr;
					if (_ &&= _(e, r)) {
						br(s, _, n, i);
						break e;
					}
					v && v(e, c, r);
				}
				switch (v = r ? At(r) : window, e) {
					case "focusin":
						(yr(v) || v.contentEditable === "true") && (Kr = v, qr = r, Jr = null);
						break;
					case "focusout":
						Jr = qr = Kr = null;
						break;
					case "mousedown":
						Yr = !0;
						break;
					case "contextmenu":
					case "mouseup":
					case "dragend":
						Yr = !1, Xr(s, n, i);
						break;
					case "selectionchange": if (Gr) break;
					case "keydown":
					case "keyup": Xr(s, n, i);
				}
				var y;
				if (sr) e: {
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
				else hr ? pr(e, n) && (b = "onCompositionEnd") : e === "keydown" && n.keyCode === 229 && (b = "onCompositionStart");
				b && (ur && n.locale !== "ko" && (hr || b !== "onCompositionStart" ? b === "onCompositionEnd" && hr && (y = kn()) : (En = i, Dn = "value" in En ? En.value : En.textContent, hr = !0)), v = Jf(r, b), 0 < v.length && (b = new qn(b, e, null, n, i), s.push({
					event: b,
					listeners: v
				}), y ? b.data = y : (y = mr(n), y !== null && (b.data = y)))), (y = lr ? gr(e, n) : _r(e, n)) && (b = Jf(r, "onBeforeInput"), 0 < b.length && (v = new qn("onBeforeInput", "beforeinput", null, n, i), s.push({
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
			if (i = i.tag, i !== 5 && i !== 26 && i !== 27 || a === null || (i = Sn(e, n), i != null && r.unshift(qf(e, i, a)), i = Sn(e, t), i != null && r.push(qf(e, i, a))), e.tag === 3) return r;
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
			s !== 5 && s !== 26 && s !== 27 || l === null || (c = l, i ? (l = Sn(n, a), l != null && o.unshift(qf(n, l, c))) : i || (l = Sn(n, a), l != null && o.push(qf(n, l, c)))), n = n.return;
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
				if (typeof r == "string") t === "body" || t === "textarea" && r === "" || on(e, r);
				else if (typeof r == "number" || typeof r == "bigint") t !== "body" && on(e, "" + r);
				else return;
				break;
			case "className":
				Wt(e, "class", r);
				break;
			case "tabIndex":
				Wt(e, "tabindex", r);
				break;
			case "dir":
			case "role":
			case "viewBox":
			case "width":
			case "height":
				Wt(e, n, r);
				break;
			case "style":
				ln(e, r, o);
				return;
			case "data": if (t !== "object") {
				Wt(e, "data", r);
				break;
			}
			case "src":
			case "href":
				if (r === "" && (t !== "a" || n !== "href") || r == null || typeof r == "function" || typeof r == "symbol" || typeof r == "boolean") {
					e.removeAttribute(n);
					break;
				}
				r = pn(r), e.setAttribute(n, r);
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
				r = pn(r), e.setAttribute(n, r);
				break;
			case "onClick":
				r != null && (e.onclick = mn);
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
				n = pn(r), e.setAttributeNS("http://www.w3.org/1999/xlink", "xlink:href", n);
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
				Q("beforetoggle", e), Q("toggle", e), Ut(e, "popover", r);
				break;
			case "xlinkActuate":
				Gt(e, "http://www.w3.org/1999/xlink", "xlink:actuate", r);
				break;
			case "xlinkArcrole":
				Gt(e, "http://www.w3.org/1999/xlink", "xlink:arcrole", r);
				break;
			case "xlinkRole":
				Gt(e, "http://www.w3.org/1999/xlink", "xlink:role", r);
				break;
			case "xlinkShow":
				Gt(e, "http://www.w3.org/1999/xlink", "xlink:show", r);
				break;
			case "xlinkTitle":
				Gt(e, "http://www.w3.org/1999/xlink", "xlink:title", r);
				break;
			case "xlinkType":
				Gt(e, "http://www.w3.org/1999/xlink", "xlink:type", r);
				break;
			case "xmlBase":
				Gt(e, "http://www.w3.org/XML/1998/namespace", "xml:base", r);
				break;
			case "xmlLang":
				Gt(e, "http://www.w3.org/XML/1998/namespace", "xml:lang", r);
				break;
			case "xmlSpace":
				Gt(e, "http://www.w3.org/XML/1998/namespace", "xml:space", r);
				break;
			case "is":
				Ut(e, "is", r);
				break;
			case "innerText":
			case "textContent": return;
			default: if (!(2 < n.length) || n[0] !== "o" && n[0] !== "O" || n[1] !== "n" && n[1] !== "N") n = dn.get(n) || n, Ut(e, n, r);
			else return;
		}
		U = !0;
	}
	function tp(e, t, n, r, a, o) {
		switch (n) {
			case "style":
				ln(e, r, o);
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
				if (typeof r == "string") on(e, r);
				else if (typeof r == "number" || typeof r == "bigint") on(e, "" + r);
				else return;
				break;
			case "onScroll":
				r != null && Q("scroll", e);
				return;
			case "onScrollEnd":
				r != null && Q("scrollend", e);
				return;
			case "onClick":
				r != null && (e.onclick = mn);
				return;
			case "suppressContentEditableWarning":
			case "suppressHydrationWarning":
			case "innerHTML":
			case "ref":
			case "innerText":
			case "textContent": return;
			default:
				if (!Ft.hasOwnProperty(n)) e: {
					if (n[0] === "o" && n[1] === "n" && (a = n.endsWith("Capture"), o = n.slice(2, a ? n.length - 7 : void 0), t = e[yt] || null, t = t == null ? null : t[n], typeof t == "function" && e.removeEventListener(o, t, a), typeof r == "function")) {
						typeof t != "function" && t !== null && (n in e ? e[n] = null : e.hasAttribute(n) && e.removeAttribute(n)), e.addEventListener(o, r, a);
						break e;
					}
					U = !0, n in e ? e[n] = r : !0 === r ? e.setAttribute(n, "") : Ut(e, n, r);
				}
				return;
		}
		U = !0;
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
				en(e, o, c, l, u, s, a, !1);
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
				t = o, n = s, e.multiple = !!r, t == null ? n != null && nn(e, !!r, n, !0) : nn(e, !!r, t, !1);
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
				an(e, r, a, o);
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
			default: if (un(t)) {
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
							m !== f && (U = !0), o = m;
							break;
						case "name":
							m !== f && (U = !0), a = m;
							break;
						case "checked":
							m !== f && (U = !0), u = m;
							break;
						case "defaultChecked":
							m !== f && (U = !0), d = m;
							break;
						case "value":
							m !== f && (U = !0), s = m;
							break;
						case "defaultValue":
							m !== f && (U = !0), c = m;
							break;
						case "children":
						case "dangerouslySetInnerHTML":
							if (m != null) throw Error(i(137, t));
							break;
						default: m !== f && $(e, t, p, m, r, f);
					}
				}
				$t(e, s, c, l, u, d, o, a);
				return;
			case "select":
				for (o in m = s = c = p = null, n) if (l = n[o], n.hasOwnProperty(o) && l != null) switch (o) {
					case "value": break;
					case "multiple": m = l;
					default: r.hasOwnProperty(o) || $(e, t, o, null, r, l);
				}
				for (a in r) if (o = r[a], l = n[a], r.hasOwnProperty(a) && (o != null || l != null)) switch (a) {
					case "value":
						o !== l && (U = !0), p = o;
						break;
					case "defaultValue":
						o !== l && (U = !0), c = o;
						break;
					case "multiple": o !== l && (U = !0), s = o;
					default: o !== l && $(e, t, a, o, r, l);
				}
				t = c, n = s, r = m, p == null ? !!r != !!n && (t == null ? nn(e, !!n, n ? [] : "", !1) : nn(e, !!n, t, !0)) : nn(e, !!n, p, !1);
				return;
			case "textarea":
				for (c in m = p = null, n) if (a = n[c], n.hasOwnProperty(c) && a != null && !r.hasOwnProperty(c)) switch (c) {
					case "value":
					case "children": break;
					default: $(e, t, c, null, r, a);
				}
				for (s in r) if (a = r[s], o = n[s], r.hasOwnProperty(s) && (a != null || o != null)) switch (s) {
					case "value":
						a !== o && (U = !0), p = a;
						break;
					case "defaultValue":
						a !== o && (U = !0), m = a;
						break;
					case "children": break;
					case "dangerouslySetInnerHTML":
						if (a != null) throw Error(i(91));
						break;
					default: a !== o && $(e, t, s, a, r, o);
				}
				rn(e, p, m);
				return;
			case "option":
				for (var h in n) p = n[h], n.hasOwnProperty(h) && p != null && !r.hasOwnProperty(h) && (h === "selected" ? e.selected = !1 : $(e, t, h, null, r, p));
				for (l in r) p = r[l], m = n[l], r.hasOwnProperty(l) && p !== m && (p != null || m != null) && (l === "selected" ? (p !== m && (U = !0), e.selected = p && typeof p != "function" && typeof p != "symbol") : $(e, t, l, p, r, m));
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
			default: if (un(t)) {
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
		return n = lp(n).createElement(e), n[vt] = r, n[yt] = t, np(n, e, t), Mt(n), n;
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
						a[Tt] || s === "SCRIPT" || s === "STYLE" || s === "LINK" && a.rel.toLowerCase() === "stylesheet" || n.removeChild(a), a = o;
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
		var a = Ot(i);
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
					nm(n), Dt(n);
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
			} else if (!e[Tt]) switch (t) {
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
		n.dangerouslySetInnerHTML != null && (e.textContent = ""), e.onclick === mn && (e.onclick = null), Dt(e);
	}
	function _m(e) {
		for (var t = e.attributes; t.length;) e.removeAttributeNode(t[0]);
		Dt(e);
	}
	var vm = /* @__PURE__ */ new Map(), ym = /* @__PURE__ */ new Set();
	function bm(e) {
		if (typeof e.getRootNode == "function") {
			var t = e.getRootNode();
			if (t.nodeType === 9 || t.nodeType === 11) return t;
		}
		return e.nodeType === 9 ? e : e.ownerDocument;
	}
	var xm = L.d;
	L.d = {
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
		var t = kt(e);
		t !== null && t.tag === 5 && t.type === "form" ? ec(t) : xm.r(e);
	}
	var wm = typeof document > "u" ? null : document;
	function Tm(e, t, n) {
		var r = wm;
		if (r && typeof t == "string" && t) {
			var i = Qt(t);
			i = "link[rel=\"" + e + "\"][href=\"" + i + "\"]", typeof n == "string" && (i += "[crossorigin=\"" + n + "\"]"), ym.has(i) || (ym.add(i), e = {
				rel: e,
				crossOrigin: n,
				href: t
			}, r.querySelector(i) === null && (t = r.createElement("link"), np(t, "link", e), Mt(t), r.head.appendChild(t)));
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
			var i = "link[rel=\"preload\"][as=\"" + Qt(t) + "\"]";
			t === "image" && n && n.imageSrcSet ? (i += "[imagesrcset=\"" + Qt(n.imageSrcSet) + "\"]", typeof n.imageSizes == "string" && (i += "[imagesizes=\"" + Qt(n.imageSizes) + "\"]")) : i += "[href=\"" + Qt(e) + "\"]";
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
				np(o, "link", e), t === "style" && (o[Et] = !0, o.onload = o.onerror = function() {
					Nt(o);
				}), Mt(o), r.head.appendChild(o);
			}
		}
	}
	function km(e, t) {
		xm.m(e, t);
		var n = wm;
		if (n && e) {
			var r = t && typeof t.as == "string" ? t.as : "script", i = "link[rel=\"modulepreload\"][as=\"" + Qt(r) + "\"][href=\"" + Qt(e) + "\"]", a = i;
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
				r = n.createElement("link"), np(r, "link", e), Mt(r), n.head.appendChild(r);
			}
		}
	}
	function Am(e, t, n) {
		xm.S(e, t, n);
		var r = wm;
		if (r && e) {
			var i = jt(r).hoistableStyles, a = Pm(e);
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
					Mt(c), np(c, "link", e), c._p = new Promise(function(e, t) {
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
			var r = jt(n).hoistableScripts, i = Rm(e), a = r.get(i);
			a || (a = n.querySelector(zm(i)), a || (e = D({
				src: e,
				async: !0
			}, t), (t = vm.get(i)) && Um(e, t), a = n.createElement("script"), Mt(a), np(a, "link", e), n.head.appendChild(a)), a = {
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
			var r = jt(n).hoistableScripts, i = Rm(e), a = r.get(i);
			a || (a = n.querySelector(zm(i)), a || (e = D({
				src: e,
				async: !0,
				type: "module"
			}, t), (t = vm.get(i)) && Um(e, t), a = n.createElement("script"), Mt(a), np(a, "link", e), n.head.appendChild(a)), a = {
				type: "script",
				instance: a,
				count: 1,
				state: null
			}, r.set(i, a));
		}
	}
	function Nm(e, t, n, r) {
		var a = (a = be.current) ? bm(a) : null;
		if (!a) throw Error(i(446));
		switch (e) {
			case "meta":
			case "title": return null;
			case "style": return typeof n.precedence == "string" && typeof n.href == "string" ? (n = Pm(n.href), t = jt(a).hoistableStyles, r = t.get(n), r || (r = {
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
					var o = jt(a).hoistableStyles, s = o.get(e);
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
			case "script": return t = n.async, n = n.src, typeof n == "string" && t && typeof t != "function" && typeof t != "symbol" ? (n = Rm(n), t = jt(a).hoistableScripts, r = t.get(n), r || (r = {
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
		return "href=\"" + Qt(e) + "\"";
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
			if (!0 !== t[Et]) {
				r.loading = 1;
				return;
			}
		} else t = e.createElement("link"), t[Et] = !0, t.onload = t.onerror = Nt.bind(null, t), np(t, "link", n), Mt(t), e.head.appendChild(t);
		r.preload = t, t.addEventListener("load", function() {
			return r.loading |= 1;
		}), t.addEventListener("error", function() {
			return r.loading |= 2;
		});
	}
	function Rm(e) {
		return "[src=\"" + Qt(e) + "\"]";
	}
	function zm(e) {
		return "script[async]" + e;
	}
	function Bm(e, t, n) {
		if (t.count++, t.instance === null) switch (t.type) {
			case "style":
				var r = e.querySelector("style[data-href~=\"" + Qt(n.href) + "\"]");
				if (r) return t.instance = r, Mt(r), r;
				var a = D({}, n, {
					"data-href": n.href,
					"data-precedence": n.precedence,
					href: null,
					precedence: null
				});
				return r = (e.ownerDocument || e).createElement("style"), Mt(r), np(r, "style", a), Vm(r, n.precedence, e), t.instance = r;
			case "stylesheet":
				a = Pm(n.href);
				var o = e.querySelector(Fm(a));
				if (o) return t.state.loading |= 4, t.instance = o, Mt(o), o;
				r = Im(n), (a = vm.get(a)) && Hm(r, a), o = (e.ownerDocument || e).createElement("link"), Mt(o);
				var s = o;
				return s._p = new Promise(function(e, t) {
					s.onload = e, s.onerror = t;
				}), np(o, "link", r), t.state.loading |= 4, Vm(o, n.precedence, e), t.instance = o;
			case "script": return o = Rm(n.src), (a = e.querySelector(zm(o))) ? (t.instance = a, Mt(a), a) : (r = n, (a = vm.get(o)) && (r = D({}, n), Um(r, a)), e = e.ownerDocument || e, a = e.createElement("script"), Mt(a), np(a, "link", r), e.head.appendChild(a), t.instance = a);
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
			if (!(a[Tt] || a[vt] || e === "link" && a.getAttribute("rel") === "stylesheet") && a.namespaceURI !== "http://www.w3.org/2000/svg") {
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
					t = a._p, typeof t == "object" && t && typeof t.then == "function" && (e.count++, e = nh.bind(e), t.then(e, e)), n.state.loading |= 4, n.instance = a, Mt(a);
					return;
				}
				a = t.ownerDocument || t, r = Im(r), (i = vm.get(i)) && Hm(r, i), a = a.createElement("link"), Mt(a);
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
		$$typeof: P,
		Provider: null,
		Consumer: null,
		_currentValue: he,
		_currentValue2: he,
		_threadCount: 0
	};
	function ch(e, t, n, r, i, a, o, s, c) {
		this.tag = 1, this.containerInfo = e, this.pingCache = this.current = this.pendingChildren = null, this.timeoutHandle = -1, this.callbackNode = this.next = this.pendingContext = this.context = this.cancelPendingCommit = null, this.callbackPriority = 0, this.expirationTimes = st(-1), this.entangledLanes = this.shellSuspendCounter = this.errorRecoveryDisabledLanes = this.expiredLanes = this.warmLanes = this.pingedLanes = this.suspendedLanes = this.pendingLanes = 0, this.entanglements = st(0), this.hiddenUpdates = st(null), this.identifierPrefix = r, this.onUncaughtError = i, this.onCaughtError = a, this.onRecoverableError = o, this.pooledCache = null, this.pooledCacheLanes = 0, this.formState = c, this.transitionTypes = null, this.incompleteTransitions = /* @__PURE__ */ new Map();
	}
	function lh(e, t, n, r, i, a, o, s, c, l, u, d) {
		return e = new ch(e, t, n, o, c, l, u, d, s), t = 1, !0 === a && (t |= 24), a = Oi(3, null, null, t), e.current = a, a.stateNode = e, t = Oa(), t.refCount++, e.pooledCache = t, t.refCount++, a.memoizedState = {
			element: r,
			isDehydrated: n,
			cache: t
		}, uo(a), e;
	}
	function uh(e) {
		return e ? (e = Ei, e) : Ei;
	}
	function dh(e, t, n, r, i, a) {
		i = uh(i), r.context === null ? r.context = i : r.pendingContext = i, r = po(t), r.payload = { element: n }, a = a === void 0 ? null : a, a !== null && (r.callback = a), n = mo(e, r, t), n !== null && (Pd(n, e, t), ho(n, e, t));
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
			var t = Ci(e, 67108864);
			t !== null && Pd(t, e, 67108864), ph(e, 67108864);
		}
	}
	function hh(e) {
		if (e.tag === 13 || e.tag === 31) {
			var t = jd();
			t = pt(t);
			var n = Ci(e, t);
			n !== null && Pd(n, e, t), ph(e, t);
		}
	}
	var gh = !0;
	function _h(e, t, n, r) {
		var i = I.T;
		I.T = null;
		var a = L.p;
		try {
			L.p = 2, yh(e, t, n, r);
		} finally {
			L.p = a, I.T = i;
		}
	}
	function vh(e, t, n, r) {
		var i = I.T;
		I.T = null;
		var a = L.p;
		try {
			L.p = 8, yh(e, t, n, r);
		} finally {
			L.p = a, I.T = i;
		}
	}
	function yh(e, t, n, r) {
		if (gh) {
			var i = bh(r);
			if (i === null) Kf(e, t, r, xh, n), Mh(e, r);
			else if (Ph(i, e, t, n, r)) r.stopPropagation();
			else if (Mh(e, r), t & 4 && -1 < jh.indexOf(e)) {
				for (; i !== null;) {
					var a = kt(i);
					if (a !== null) switch (a.tag) {
						case 3:
							if (a = a.stateNode, a.current.memoizedState.isDehydrated) {
								var o = tt(a.pendingLanes);
								if (o !== 0) {
									var s = a;
									for (s.pendingLanes |= 2, s.entangledLanes |= 2; o;) {
										var c = 1 << 31 - Je(o);
										s.entanglements[1] |= c, o &= ~c;
									}
									Ef(a), !(q & 6) && (gd = Le() + 500, Df(0, !1));
								}
							}
							break;
						case 31:
						case 13: s = Ci(a, 2), s !== null && Pd(s, a, 2), zd(), ph(a, 2);
					}
					if (a = bh(r), a === null && Kf(e, t, r, xh, n), a === i) break;
					i = a;
				}
				i !== null && r.stopPropagation();
			} else Kf(e, t, r, null, n);
		}
	}
	function bh(e) {
		return e = gn(e), Sh(e);
	}
	var xh = null;
	function Sh(e) {
		if (xh = null, e = Ot(e), e !== null) {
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
			case "message": switch (Re()) {
				case ze: return 2;
				case Be: return 8;
				case Ve:
				case He: return 32;
				case Ue: return 268435456;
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
		}, t !== null && (t = kt(t), t !== null && mh(t)), e) : (e.eventSystemFlags |= r, t = e.targetContainers, i !== null && t.indexOf(i) === -1 && t.push(i), e);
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
		var t = Ot(e.target);
		if (t !== null) {
			var n = o(t);
			if (n !== null) {
				if (t = n.tag, t === 13) {
					if (t = s(n), t !== null) {
						e.blockedOn = t, gt(e.priority, function() {
							hh(n);
						});
						return;
					}
				} else if (t === 31) {
					if (t = c(n), t !== null) {
						e.blockedOn = t, gt(e.priority, function() {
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
				hn = r, n.target.dispatchEvent(r), hn = null;
			} else return t = kt(n), t !== null && mh(t), e.blockedOn = n, !1;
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
				var a = kt(n);
				a !== null && (e.splice(t, 3), t -= 3, Qs(a, {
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
			var i = n[r], a = n[r + 1], o = i[yt] || null;
			if (typeof a == "function") o || Vh(n);
			else if (o) {
				var s = null;
				if (a && a.hasAttribute("formAction")) {
					if (i = a, o = a[yt] || null) s = o.formAction;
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
			dh(e.current, 2, null, e, null, null), zd(), t[bt] = null;
		}
	};
	function Gh(e) {
		this._internalRoot = e;
	}
	Gh.prototype.unstable_scheduleHydration = function(e) {
		if (e) {
			var t = ht();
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
	L.findDOMNode = function(e) {
		var t = e._reactInternals;
		if (t === void 0) throw typeof e.render == "function" ? Error(i(188)) : (e = Object.keys(e).join(","), Error(i(268, e)));
		return e = d(t), e = e === null ? null : p(e), e = e === null ? null : e.stateNode, e;
	};
	var qh = {
		bundleType: 0,
		version: "19.3.1",
		rendererPackageName: "react-dom",
		currentDispatcherRef: I,
		reconcilerVersion: "19.3.1"
	};
	if (typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ < "u") {
		var Jh = __REACT_DEVTOOLS_GLOBAL_HOOK__;
		if (!Jh.isDisabled && Jh.supportsFiber) try {
			Ke = Jh.inject(qh), qe = Jh;
		} catch {}
	}
	e.createRoot = function(e, t) {
		if (!a(e)) throw Error(i(299));
		var n = !1, r = "", o = xc, s = Sc, c = Cc;
		return t != null && (!0 === t.unstable_strictMode && (n = !0), t.identifierPrefix !== void 0 && (r = t.identifierPrefix), t.onUncaughtError !== void 0 && (o = t.onUncaughtError), t.onCaughtError !== void 0 && (s = t.onCaughtError), t.onRecoverableError !== void 0 && (c = t.onRecoverableError)), t = lh(e, 1, !1, null, null, n, r, null, o, s, c, Uh), e[bt] = t.current, Wf(e), new Wh(t);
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
})), _ = /* @__PURE__ */ c(u(), 1), v = g(), y = /* @__PURE__ */ new Set([
	"topbar",
	"sidebar",
	"rail",
	"monitor",
	"stage",
	"overlay"
]), b = (e, t) => (e.order ?? 100) - (t.order ?? 100) || String(e.id).localeCompare(String(t.id));
function x(e, t) {
	if (!y.has(e)) throw Error(`Registry: unbekannter Bereich "${e}"`);
	let n = String(t?.id || "");
	if (!n) throw Error(`Registry: ${e} ohne id`);
	if (t.group !== !0 && typeof t.mount != "function") throw Error(`Registry: ${e}/${n} ohne mount`);
	return Object.freeze({
		...t,
		id: n,
		area: e
	});
}
function S() {
	let e = new Map([...y].map((e) => [e, []])), t = /* @__PURE__ */ new Set();
	return {
		add: (n, r) => {
			let i = x(n, r), a = `${n}/${i.id}`;
			if (t.has(a)) throw Error(`Registry: doppelte id ${a}`);
			return t.add(a), e.get(n).push(i), i;
		},
		set(n, r) {
			let i = x(n, r), a = e.get(n);
			if (a.length) throw Error(`Registry: ${n} ist bereits belegt (${a[0].id})`);
			return t.add(`${n}/${i.id}`), a.push(i), i;
		},
		list(t) {
			if (!y.has(t)) throw Error(`Registry: unbekannter Bereich "${t}"`);
			return e.get(t).slice().sort(b);
		},
		first(e) {
			return this.list(e)[0] || null;
		},
		ids() {
			return [...t].sort();
		}
	};
}
// factory/ui/core.js
var C = (e) => document.getElementById(e), w = (e) => String(e ?? "").replace(/[&<>"']/g, (e) => ({
	"&": "&amp;",
	"<": "&lt;",
	">": "&gt;",
	"\"": "&quot;",
	"'": "&#39;"
})[e]), T = 2400, E = 45, D = 60;
function O(e) {
	return Math.max(T, String(e).length * E);
}
function k(e, { severity: t = "info" } = {}) {
	let n = C("toast"), r = String(e ?? "");
	return !n || !r || (n.setAttribute?.("role", t === "error" ? "alert" : "status"), n.setAttribute?.("aria-live", t === "error" ? "assertive" : "polite"), n.setAttribute?.("data-severity", t), n.textContent === r ? (n.textContent = "", clearTimeout(k.repeatTimer), k.repeatTimer = setTimeout(() => {
		n.textContent = r;
	}, D)) : (clearTimeout(k.repeatTimer), k.repeatTimer = null, n.textContent = r), n.classList.add("show"), clearTimeout(k.timer), k.timer = setTimeout(() => n.classList.remove("show"), O(r))), r;
}
var A = {
	400: "Eingabe prüfen",
	401: "Token setzen (FACTORY_TOKEN)",
	403: "Token oder erlaubte Origin prüfen (FACTORY_TOKEN, FACTORY_EXTRA_ORIGINS)",
	404: "ID oder Route prüfen",
	409: "Zustand neu laden, dann erneut versuchen",
	413: "Eingabe verkleinern",
	429: "kurz warten, dann erneut versuchen"
}, j = {
	forbidden: "Token oder erlaubte Origin prüfen (FACTORY_TOKEN, FACTORY_EXTRA_ORIGINS)",
	not_found: "ID oder Route prüfen",
	unknown_role: "Rolle aus /api/roles wählen",
	session_required: "Session anlegen oder auswählen",
	session_closed: "andere Session wählen",
	too_large: "Eingabe verkleinern",
	patch_disabled: "Patch-Schnittstelle ist deaktiviert"
};
function M(e, t, n) {
	return n ? `Feld "${n}" korrigieren` : j[t] || A[e] || (e >= 500 ? "erneut versuchen; sonst Log prüfen" : "");
}
function ee(e, { status: t = 0, code: n = null, feld: r = null, nextAction: i = "" } = {}) {
	let a = Error(e);
	return a.status = t, a.code = n, a.feld = r, a.nextAction = i || M(t, n, r), a;
}
async function N(e, t) {
	let n;
	try {
		n = await fetch(e, t);
	} catch {
		throw ee("Server nicht erreichbar", { nextAction: "Daemon starten oder Verbindung prüfen" });
	}
	let r = await n.json().catch(() => ({}));
	if (!n.ok) throw ee(r.error || "HTTP " + n.status, {
		status: n.status,
		code: r.code || "http_" + n.status,
		feld: r.feld || null,
		nextAction: r.nextAction || ""
	});
	return r;
}
function P(e, t = "") {
	let n = (t ? t + ": " : "") + (e?.message || "Unbekannter Fehler"), r = e?.feld ? " [Feld: " + e.feld + "]" : "", i = e?.nextAction ? " — " + e.nextAction : "", a = n + r + i;
	return k(a, { severity: "error" }), a;
}
// factory/ui/cast.js
var te = Object.freeze([
	{
		id: "shinon",
		role: "orchestrator",
		name: "Shinon",
		tone: "trocken",
		accent: "#6ef7c8",
		perspective: "Die Orchestratorin",
		aliases: ["legacy-shinon"]
	},
	{
		id: "vannon",
		role: "main",
		name: "Vannon",
		tone: "handwerklich",
		accent: "#ffae82",
		perspective: "Der Solo Developer",
		aliases: ["legacy-vannon"]
	},
	{
		id: "lhytaria",
		role: "editor",
		name: "Lhytaria",
		tone: "bestimmt",
		accent: "#c29bff",
		perspective: "Die Edit-Expertin",
		aliases: ["legacy-lhytaria"]
	},
	{
		id: "lillith",
		role: "evil-twin",
		name: "Lillith",
		tone: "spoettisch",
		accent: "#ff5cae",
		perspective: "The Evil Rein",
		aliases: ["legacy-lillith"]
	},
	{
		id: "jenova",
		role: "crosscheck",
		name: "Jenova",
		tone: "trocken",
		accent: "#78c8ff",
		perspective: "Die Zeugin mit zwei Blicken",
		aliases: ["legacy-jenova"]
	}
]), ne = new Map(te.map((e) => [e.role, e])), re = Object.freeze({
	"department-manager": {
		name: "Aoi",
		tone: "bestimmt"
	},
	"team-lead": {
		name: "Ren",
		tone: "knapp"
	},
	thinker: {
		name: "Sora",
		tone: "neugierig"
	},
	atomizer: {
		name: "Mio",
		tone: "schnell"
	},
	"static-analyst": {
		name: "Hana",
		tone: "ruhig"
	},
	"test-agent": {
		name: "Rin",
		tone: "spielerisch"
	},
	"art-director": {
		name: "Mira",
		tone: "neugierig"
	}
}), F = Object.freeze(Object.fromEntries(te.flatMap((e) => (e.aliases || []).map((t) => [t, e.role])))), ie = Object.freeze({ kuro: "orchestrator" }), ae = Object.freeze({
	...F,
	...ie
}), oe = Object.freeze({
	"department-manager": "#a58cff",
	"team-lead": "#ff9d6e",
	thinker: "#7fb2ff",
	atomizer: "#ff9ec4",
	"static-analyst": "#a8e6cf",
	"test-agent": "#ffc9a8",
	"code-searcher": "#8ae0a8",
	"code-researcher": "#e8c79a",
	basher: "#d98c6a",
	compress: "#b9c6d8",
	distill: "#e0a95e",
	"export-mapper": "#8f9cff",
	"file-picker": "#d8b46a",
	"function-mapper": "#6ad4e0",
	gate: "#e06a5e",
	harden: "#a9b4c2",
	harvest: "#9fd66a",
	kontext: "#b08ae0",
	"post-commit": "#c9a77a",
	preflight: "#e0d06a",
	publish: "#7aa8e0",
	reason: "#b79ae0",
	"red-team": "#ff7a6e",
	synthesize: "#6ae0c0",
	"git-scout": "#8ae0a8",
	"git-rebaser": "#d98c6a",
	"git-conflict-thinker": "#b79ae0",
	"git-integrator": "#c9a77a",
	runner: "#c9b8a0"
}), se = Object.freeze({
	...Object.fromEntries(Object.entries(re).map(([e, t]) => [e, {
		name: t.name,
		tone: t.tone,
		accent: oe[e]
	}])),
	...Object.fromEntries(te.map((e) => [e.role, {
		name: e.name,
		tone: e.tone,
		accent: e.accent,
		perspective: e.perspective,
		portrait: e.id
	}]))
});
Object.freeze([
	...te.map((e) => e.role),
	...Object.keys(re),
	...Object.keys(F)
]), Object.freeze({
	orchestrator: Object.freeze(["Kuro"]),
	editor: Object.freeze(["Yui"]),
	crosscheck: Object.freeze(["Nao"])
});
var ce = Object.freeze({
	"department-manager": "department-manager",
	"team-lead": "team-lead",
	thinker: "thinker",
	atomizer: "atomizer",
	"static-analyst": "static-analyst",
	"test-agent": "test-agent",
	"code-searcher": "code-searcher",
	"code-researcher": "code-researcher",
	basher: "basher",
	compress: "compress",
	distill: "distill",
	"export-mapper": "export-mapper",
	"file-picker": "file-picker",
	"function-mapper": "function-mapper",
	gate: "gate",
	harden: "harden",
	harvest: "harvest",
	kontext: "kontext",
	"post-commit": "post-commit",
	preflight: "preflight",
	publish: "publish",
	reason: "reason",
	"red-team": "red-team",
	synthesize: "synthesize",
	"git-scout": "code-searcher",
	"git-rebaser": "basher",
	"git-conflict-thinker": "reason",
	"git-integrator": "post-commit"
}), le = Object.freeze({
	...ce,
	...Object.fromEntries(te.map((e) => [e.role, e.id])),
	...Object.fromEntries(Object.entries(F).map(([e, t]) => [e, ne.get(t)?.id || t]))
}), ue = Object.freeze([.../* @__PURE__ */ new Set([
	...te.map((e) => e.id),
	...Object.values(le),
	"runner"
])]);
Object.freeze({
	shinon: {
		archetype: "Sukkubus-Orchestratorin",
		marks: [
			"Elfenbeinhörner",
			"gefaltete Fledermausflügel",
			"grüne Dirigierfäden"
		]
	},
	vannon: {
		archetype: "Schmiedemeister",
		marks: [
			"rußiges Stirnband",
			"Schutzbrille im Haar",
			"Hammer mit Funken"
		]
	},
	lhytaria: {
		archetype: "Uhrwerk-Androidin",
		marks: [
			"Segmentnähte im Porzellangesicht",
			"Messingzahnrad an der Schläfe",
			"silberne Pinzette"
		]
	},
	lillith: {
		archetype: "Teufelsmädchen",
		marks: [
			"zwei rote Hörner",
			"Spatenschwanz",
			"einzelner Fangzahn"
		]
	},
	jenova: {
		archetype: "Spiegelzeugin",
		marks: [
			"Silberhaar mit rosafarbenem Schimmer",
			"Heterochromie aus Rot und Grau",
			"rot-schwarze Reißverschlussjacke"
		]
	},
	"department-manager": {
		archetype: "Drachenblut-Quartiermeisterin",
		marks: [
			"Drachenschuppen-Schulter",
			"bernsteinfarbene Augen",
			"Buch am Gürtel"
		]
	},
	"team-lead": {
		archetype: "Zwergen-Feldwebel",
		marks: [
			"Kupferbart mit Ringen",
			"Signalpfeife im Mundwinkel",
			"eiserner Halsreif"
		]
	},
	thinker: {
		archetype: "Orakel",
		marks: [
			"milchige Augen",
			"Mondsichel-Reif",
			"schwebende Tintentropfen"
		]
	},
	atomizer: {
		archetype: "Alchemistin",
		marks: [
			"Messingbrille mit grünen Gläsern",
			"Brandnarbe an der Schläfe",
			"Glasretorte"
		]
	},
	"static-analyst": {
		archetype: "Runenleserin",
		marks: [
			"Runen auf der Wange",
			"Kette aus Rechenpfennigen",
			"schwerer Foliant"
		]
	},
	"test-agent": {
		archetype: "Golem-Tüftlerin",
		marks: [
			"Lehmgolem auf der Schulter",
			"Meißel in der Hand",
			"geflickte Schürze"
		]
	},
	"code-searcher": {
		archetype: "Spurenleserin",
		marks: [
			"Federkapuze",
			"Narbe über der Nase",
			"Messingfernrohr"
		]
	},
	"code-researcher": {
		archetype: "Archivmagier",
		marks: [
			"Halbmondbrille",
			"Eule auf der Schulter",
			"Tintenfinger"
		]
	},
	basher: {
		archetype: "Ork-Schmied",
		marks: [
			"Stoßzähne",
			"graugrüne Haut",
			"Eisenkette"
		]
	},
	compress: {
		archetype: "Gargoyle",
		marks: [
			"einzelnes Stirnhorn",
			"grün glühende Steinrisse",
			"gefaltete Steinflügel"
		]
	},
	distill: {
		archetype: "Hexe",
		marks: [
			"Spitzhut mit Amuletten",
			"schwarze Katze",
			"Kupferkessel"
		]
	},
	"export-mapper": {
		archetype: "Kartograf",
		marks: [
			"Sternkarte",
			"Messingsextant",
			"Narbe an der Braue"
		]
	},
	"file-picker": {
		archetype: "Schlüsselmeisterin",
		marks: [
			"Rabenfederumhang",
			"Schlüsselring",
			"weiße Haarsträhne"
		]
	},
	"function-mapper": {
		archetype: "Spinnmagierin",
		marks: [
			"Mottenflügel hinter den Ohren",
			"Silberfäden",
			"Nadel am Gürtel"
		]
	},
	gate: {
		archetype: "Torwächter-Troll",
		marks: [
			"moosgrüne Steinhaut",
			"übergroßer Tor-Schlüssel",
			"Handlaterne"
		]
	},
	harden: {
		archetype: "Walküre",
		marks: [
			"geflügelter Helm",
			"blonder Zopf",
			"Rundschild auf dem Rücken"
		]
	},
	harvest: {
		archetype: "Druidin",
		marks: [
			"Hirschgeweih",
			"Moosumhang",
			"Schale mit leuchtenden Samen"
		]
	},
	kontext: {
		archetype: "Sphinx",
		marks: [
			"Löwenohren",
			"Federkranz",
			"Schriftrolle"
		]
	},
	"post-commit": {
		archetype: "Zeitmönch",
		marks: [
			"Uhr-Tätowierung am Kopf",
			"Sanduhr am Hals",
			"Zahnrad-Rosenkranz"
		]
	},
	preflight: {
		archetype: "Greifenreiterin",
		marks: [
			"Feder-Schulterplatte",
			"Fliegerbrille",
			"Windnarbe"
		]
	},
	publish: {
		archetype: "Herold",
		marks: [
			"Federhut",
			"Messingtrompete",
			"Wappenrock mit grünem Zeichen"
		]
	},
	reason: {
		archetype: "Vampirgelehrter",
		marks: [
			"hoher Stehkragen",
			"blasse Haut",
			"Kelch mit dunklem Rot"
		]
	},
	"red-team": {
		archetype: "Schattenassassine",
		marks: [
			"rote Halbmaske",
			"zwei Dolche",
			"zerrissener roter Schal"
		]
	},
	synthesize: {
		archetype: "Chimärenbeschwörerin",
		marks: [
			"verschiedenfarbige Augen",
			"zwei schwebende Leuchtkugeln",
			"genähter Lederkragen"
		]
	},
	runner: {
		archetype: "Kobold-Bote",
		marks: [
			"große Fledermausohren",
			"Ledertasche über der Brust",
			"geschuppte Unterarme"
		]
	}
});
var de = Object.freeze([
	"orchestrator",
	"department-manager",
	"team-lead",
	"thinker",
	"atomizer",
	"editor",
	"crosscheck",
	"static-analyst",
	"test-agent"
].map((e) => ({
	role: e,
	name: R(e),
	accent: _e(e),
	portrait: he(le[e])
})));
new Map(de.map((e, t) => [e.role, t]));
var fe = 12, pe = Object.freeze({
	trocken: "sachlich",
	bestimmt: "knapp",
	knapp: "knapp",
	neugierig: "sachlich",
	schnell: "knapp",
	handwerklich: "warm",
	spoettisch: "sarkastisch",
	ruhig: "sachlich",
	spielerisch: "warm"
});
function me(e) {
	let t = String(e ?? ""), n = 0;
	for (let e of t) n = n * 31 + e.charCodeAt(0) >>> 0;
	return n;
}
function I(e) {
	let t = String(e || "").trim().toLowerCase();
	return ae[t] || t;
}
function L(e) {
	let t = I(e);
	return le[t] || ue[me(t) % ue.length];
}
function he(e) {
	return "/ui/agent-" + (ue.includes(e) ? e : "runner") + ".png";
}
function ge(e) {
	return he(L(e));
}
function _e(e) {
	let t = I(e);
	return se[t]?.accent || oe[t] || [
		"#6ef7c8",
		"#c29bff",
		"#ffae82",
		"#78c8ff",
		"#ff9ec4",
		"#a8e6cf",
		"#ffe08a",
		"#d8b4ff",
		"#ffc9a8",
		"#8ae0a8",
		"#b9c6d8",
		"#e0a95e"
	][me(t) % fe];
}
function R(e) {
	let t = String(e || "");
	return se[I(t)]?.name || t;
}
function z(e) {
	return se[I(e)]?.tone || "trocken";
}
function B(e) {
	return pe[z(e)] || "sachlich";
}
function ve(e) {
	let t = I(e);
	return Object.entries(F).filter(([, e]) => e === t).map(([e]) => e);
}
function ye(e) {
	let t = String(e || "").trim(), n = I(t), r = se[n] || null;
	return {
		role: t,
		canonicalRole: n,
		name: r?.name || t,
		tone: r?.tone || "trocken",
		accent: r?.accent || _e(t),
		portrait: L(t),
		perspective: r?.perspective || "",
		legacy: t !== n && !!r
	};
}
function be(e = []) {
	let t = /* @__PURE__ */ new Set(), n = /* @__PURE__ */ new Map(), r = /* @__PURE__ */ new Set(), i = [];
	for (let t of e) {
		let e = typeof t == "string" ? t : String(t?.id ?? ""), n = typeof t == "string" ? "" : String(t?.role ?? "");
		e && !r.has(e) && (r.add(e), i.push({
			id: e,
			role: n
		}));
	}
	i.sort((e, t) => e.id < t.id ? -1 : +(e.id > t.id));
	let a = [];
	for (let e of i) {
		let r = ue.indexOf(le[e.role]);
		r >= 0 && !t.has(r) ? (t.add(r), n.set(e.id, ue[r])) : a.push(e);
	}
	let o = ue.indexOf("runner");
	for (let e of a) {
		let r = le[e.role] ? o : me(e.id) % ue.length;
		for (let i = 0; i < ue.length; i += 1) {
			let a = (r + i) % ue.length;
			if (!t.has(a)) {
				t.add(a), n.set(e.id, ue[a]);
				break;
			}
		}
	}
	return n;
}
var xe = Object.freeze(["orchestrator", "legacy-shinon"]);
function Se(e) {
	let t = String(e || "");
	if (!xe.includes(t)) return null;
	let n = ye(t);
	return Object.freeze({
		id: n.portrait,
		role: t,
		name: n.name,
		accent: n.accent,
		perspective: n.perspective
	});
}
var Ce = Object.freeze(Object.fromEntries(xe.map((e) => [e, Se(e)]))), we = (e) => String(e).padStart(2, "0"), Te = () => {
	let e = /* @__PURE__ */ new Date();
	return we(e.getHours()) + ":" + we(e.getMinutes()) + ":" + we(e.getSeconds());
}, Ee = (e) => {
	if (!e) return "—";
	let t = new Date(e);
	return Number.isNaN(t.getTime()) ? e : we(t.getHours()) + ":" + we(t.getMinutes()) + ":" + we(t.getSeconds());
}, De = (e) => {
	if (!e) return "—";
	let t = new Date(e);
	return Number.isNaN(t.getTime()) ? String(e) : `${we(t.getDate())}.${we(t.getMonth() + 1)}.${t.getFullYear()}`;
};
function Oe(e = {}, { compact: t = !1 } = {}) {
	let n = e.archivedAt, r = t ? e.purgeAfter : e.expiresAt || e.purgeAfter;
	if (t) {
		let t = e.daysLeft ?? 0;
		return `Archiv ${n ? De(n) : "?"} · ${r ? `${t} T` : "ohne Frist"}`;
	}
	let i = n ? `Archiviert ${De(n)}` : "Archivdatum unbekannt", a = r ? `löscht ${De(r)}` : "keine Löschfrist", o = r && Number.isFinite(Number(e.daysLeft)) ? `${e.daysLeft} T` : "";
	return `${i} · ${a}${o ? ` · ${o}` : ""}`;
}
var ke = (e) => e >= 1e3 ? (e / 1e3).toFixed(e >= 1e4 ? 0 : 1) + "k" : String(e || 0);
function Ae(e) {
	if (!e) return "";
	let t = Date.now() - new Date(e).getTime();
	if (!Number.isFinite(t) || t < 0) return "";
	let n = Math.floor(t / 1e3);
	if (n < 60) return n + "s";
	let r = Math.floor(n / 60);
	return r < 60 ? r + "m" : Math.floor(r / 60) + "h";
}
function je(e) {
	if (!e.finishedAt) return Ae(e.createdAt);
	let t = new Date(e.finishedAt).getTime() - new Date(e.createdAt).getTime();
	return !Number.isFinite(t) || t < 0 ? "" : t < 1e3 ? Math.round(t) + "ms" : Math.round(t / 1e3) + "s";
}
// factory/ui/store-selectors.js
function Me(e, t) {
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
var Ne = /* @__PURE__ */ new Set([
	"queued",
	"running",
	"waiting"
]);
function Pe(e, t, { allowAny: n = !1 } = {}) {
	let r = String(t || "");
	return !n && !r ? null : (Array.isArray(e) ? e : []).find((e) => e && e.role === "orchestrator" && String(e.jobKind || "work") !== "skill_outjob" && Ne.has(e.state) && (n || e.sessionId === r)) || null;
}
function Fe({ itemCount: e = 0, itemHeight: t = 44, scrollTop: n = 0, viewportHeight: r = 320, overscan: i = 4, threshold: a = 40 } = {}) {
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
function V(e, t, n = Me) {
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
var Ie = {
	chat: "Frage senden",
	quick: "Job senden",
	mission: "Mission starten"
};
function Le({ lane: e, live: t = !1 } = {}) {
	return t ? "Nachricht senden" : Ie[String(e || "")] || "Mission starten";
}
function Re(e, t = "") {
	return e === "chat" ? t ? `${t} antwortet direkt` : "Der Orchestrator antwortet direkt" : e === "quick" ? "Ein einzelner Job" : e === "mission" ? "Startet eine Mission" : "";
}
function ze(e, t) {
	let n = String(e || "").trim(), r = String(t || "").trim();
	return [n, r ? `Kontext: ${r}` : ""].filter(Boolean).join("\n\n");
}
var Be = {
	live: {
		short: "live",
		long: "Verbunden"
	},
	stale: {
		short: "veraltet",
		long: "Veraltet"
	},
	reconnecting: {
		short: "verbinde",
		long: "Verbinde …"
	},
	offline: {
		short: "offline",
		long: "Offline"
	}
};
function Ve(e, { short: t = !1 } = {}) {
	let n = String(e || ""), r = Be[n];
	return r ? t ? r.short : r.long : n || (t ? "rufe" : "Unbekannt");
}
function He(e, t = 96) {
	if (!e) return !0;
	let n = Number(e.scrollHeight) - Number(e.scrollTop) - Number(e.clientHeight);
	return !Number.isFinite(n) || n <= t;
}
function Ue(e, t) {
	let n = Math.max(0, Number(t) || 0);
	return Math.max(0, Number(e) || 0) + n;
}
function We(e) {
	return String(e || "").toLowerCase().split(/\s+/).map((e) => e.trim()).filter(Boolean);
}
function Ge(e, t) {
	if (!t || !t.length) return !0;
	let n = String(e || "");
	return t.every((e) => n.includes(e));
}
function Ke(e, t) {
	return e ? "Weniger anzeigen" : `Alle anzeigen · ${t}`;
}
// node_modules/react/cjs/react-jsx-runtime.production.js
var qe = /* @__PURE__ */ o(((e) => {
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
})), H = (/* @__PURE__ */ o(((e, t) => {
	t.exports = qe();
})))();
function Je(e = {}) {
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
function Ye({ booted: e, children: t }) {
	return e ? t : /* @__PURE__ */ (0, H.jsx)("span", {
		className: "skel",
		role: "status",
		"aria-label": "wird geladen"
	});
}
function Xe({ store: e }) {
	let { status: t, routing: n, rpmHist: r, connection: i, booted: a } = V(e, e.selectors.topbar), [o, s] = (0, _.useState)(() => Te());
	(0, _.useEffect)(() => {
		let e = setInterval(() => s(Te()), 1e3);
		return () => clearInterval(e);
	}, []);
	let c = Je(t), l = n?.keys || [], u = l.reduce((e, t) => e + t.rpm, 0), d = Math.max(Number(n?.expectedLimit || 0), Number(n?.rpmLimit || 0) * l.length), f = Math.max(1, ...r.length ? r : [1]), p = r.map((e, t) => `${(t * (128 / Math.max(1, r.length - 1))).toFixed(1)},${(26 - e / f * 22).toFixed(1)}`).join(" "), m = i?.state === "offline" ? "dot dead" : c.length ? "dot live" : "dot";
	return /* @__PURE__ */ (0, H.jsxs)("header", {
		className: "top",
		children: [
			/* @__PURE__ */ (0, H.jsxs)("div", {
				className: "brand",
				children: [
					/* @__PURE__ */ (0, H.jsx)("span", {
						className: m,
						id: "dot",
						"aria-hidden": "true"
					}),
					/* @__PURE__ */ (0, H.jsx)("span", {
						className: "word",
						children: "FACTORY"
					}),
					/* @__PURE__ */ (0, H.jsx)("span", {
						className: "sub",
						title: "Gildenhalle",
						children: "Leitstand"
					})
				]
			}),
			/* @__PURE__ */ (0, H.jsxs)("div", {
				className: "kpistrip",
				children: [
					/* @__PURE__ */ (0, H.jsxs)("div", {
						className: "metric",
						children: [/* @__PURE__ */ (0, H.jsx)("span", {
							className: "k",
							children: "Warteschlange"
						}), /* @__PURE__ */ (0, H.jsx)("span", {
							className: "v",
							id: "m-queue",
							children: /* @__PURE__ */ (0, H.jsx)(Ye, {
								booted: a,
								children: t?.queue || 0
							})
						})]
					}),
					/* @__PURE__ */ (0, H.jsxs)("div", {
						className: "metric",
						title: a ? `${t?.blockedJobs || 0} blockierte Jobs` : "wird geladen",
						children: [/* @__PURE__ */ (0, H.jsx)("span", {
							className: "k",
							children: "Blockiert"
						}), /* @__PURE__ */ (0, H.jsx)("span", {
							className: "v sm",
							id: "m-blocked",
							children: /* @__PURE__ */ (0, H.jsx)(Ye, {
								booted: a,
								children: t?.blockedMissions || 0
							})
						})]
					}),
					/* @__PURE__ */ (0, H.jsxs)("div", {
						className: "metric",
						title: "Offene Entscheidungen und Eskalationen",
						children: [/* @__PURE__ */ (0, H.jsx)("span", {
							className: "k",
							children: "Entscheidung"
						}), /* @__PURE__ */ (0, H.jsx)("span", {
							className: "v sm",
							id: "m-escalation",
							children: /* @__PURE__ */ (0, H.jsx)(Ye, {
								booted: a,
								children: t?.openEscalations || 0
							})
						})]
					}),
					/* @__PURE__ */ (0, H.jsxs)("div", {
						className: "metric wide",
						children: [/* @__PURE__ */ (0, H.jsx)("span", {
							className: "k",
							children: "Im Werk"
						}), /* @__PURE__ */ (0, H.jsx)("span", {
							className: "v sm",
							id: "m-running",
							children: a ? i?.state === "offline" ? "stille" : c.length ? c.map((e) => `${e.role} · ${String(e.id || "—").slice(-6)}`).join(" · ") : "—" : /* @__PURE__ */ (0, H.jsx)("span", {
								className: "skel",
								role: "status",
								"aria-label": "wird geladen"
							})
						})]
					}),
					/* @__PURE__ */ (0, H.jsxs)("div", {
						className: "metric",
						children: [/* @__PURE__ */ (0, H.jsx)("span", {
							className: "k",
							children: "Board-Pings"
						}), /* @__PURE__ */ (0, H.jsx)("span", {
							className: "v",
							id: "m-pings",
							children: /* @__PURE__ */ (0, H.jsx)(Ye, {
								booted: a,
								children: t?.board?.pings || 0
							})
						})]
					}),
					/* @__PURE__ */ (0, H.jsxs)("div", {
						className: "metric rpm",
						children: [/* @__PURE__ */ (0, H.jsxs)("span", {
							className: "k",
							title: n?.endpoint ? `Endpoint ${n.endpoint}` : "Schmiede-Atem",
							children: [
								"Requests/Min · ",
								l.length,
								" Keys"
							]
						}), /* @__PURE__ */ (0, H.jsxs)("div", {
							className: "rpmrow",
							children: [
								/* @__PURE__ */ (0, H.jsx)("div", {
									className: "bars",
									id: "m-bars",
									children: l.length ? l.map((e) => {
										let t = Math.max(0, Math.min(1, e.rpm / Math.max(1, e.learnedLimit))), n = Math.max(3, Math.round(t * 26)), r = e.cooldownMs ? "cool" : t > .7 ? "warm" : "hot";
										return /* @__PURE__ */ (0, H.jsx)("span", {
											className: `bar ${r}`,
											style: { height: `${n}px` },
											title: e.key
										}, e.key);
									}) : /* @__PURE__ */ (0, H.jsx)("span", {
										className: "k",
										children: "keine Schlüssel"
									})
								}),
								/* @__PURE__ */ (0, H.jsx)("span", {
									className: "v sm num",
									id: "m-rpm",
									title: a ? `live ${u} / erwartet ${d}` : "wird geladen",
									children: /* @__PURE__ */ (0, H.jsxs)(Ye, {
										booted: a,
										children: [
											u,
											"/",
											d
										]
									})
								}),
								/* @__PURE__ */ (0, H.jsx)("div", {
									className: "spark",
									children: /* @__PURE__ */ (0, H.jsx)("svg", {
										id: "spark",
										viewBox: "0 0 128 28",
										preserveAspectRatio: "none",
										"aria-hidden": "true",
										children: /* @__PURE__ */ (0, H.jsx)("polyline", { points: p })
									})
								})
							]
						})]
					}),
					/* @__PURE__ */ (0, H.jsxs)("div", {
						className: "metric model",
						title: t?.modell || "kein Modell gewählt",
						children: [/* @__PURE__ */ (0, H.jsx)("span", {
							className: "k",
							title: "Stimme",
							children: "Modell"
						}), /* @__PURE__ */ (0, H.jsx)("span", {
							className: "v sm",
							id: "m-model",
							children: /* @__PURE__ */ (0, H.jsx)(Ye, {
								booted: a,
								children: t?.modell || "—"
							})
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, H.jsxs)("div", {
				className: "clock",
				children: [/* @__PURE__ */ (0, H.jsx)("span", {
					className: "conn-badge",
					id: "conn-state",
					"data-state": i?.state || "reconnecting",
					title: i?.error || "",
					children: Ve(i?.state, { short: !0 })
				}), /* @__PURE__ */ (0, H.jsx)("span", {
					id: "clock",
					children: o
				})]
			}),
			/* @__PURE__ */ (0, H.jsx)("button", {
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
// factory/web/GuildPanel.jsx
function Ze(e, t = 78) {
	let n = String(e || "").replace(/\s+/g, " ").trim();
	return n.length > t ? `${n.slice(0, t - 1)}…` : n;
}
function Qe(e) {
	return (e?.skills || []).map((e) => e?.name).filter(Boolean).join(", ");
}
function $e({ store: e, actorId: t }) {
	let n = V(e, (e) => e.relationByActor?.[t] || null), r = V(e, (e) => !!e.relationLoading?.[t]), i = V(e, (e) => e.relationError?.[t] || "");
	if ((0, _.useEffect)(() => {
		t && e.loadRelation?.(t);
	}, [t, e]), i) return /* @__PURE__ */ (0, H.jsx)("small", {
		className: "sb-guild-relation is-bad",
		children: "Fokus nicht lesbar"
	});
	if (!n) return r ? /* @__PURE__ */ (0, H.jsx)("small", {
		className: "sb-guild-relation",
		children: "Fokus lädt…"
	}) : null;
	let a = n.state;
	if (!a) return null;
	let o = [`Fokus ${Number(a.focus || 0).toFixed(1)}`, `Marker ${Number(a.markers || 0)}`], s = n.rivalry;
	return s && o.push(`Rivale ${s.rivalName} ${s.wins}:${s.losses}`), /* @__PURE__ */ (0, H.jsx)("small", {
		className: "sb-guild-relation",
		title: [`Schwelle ${Math.round(Number(a.threshold || 0) * 100)}% · Eskalation ${a.escalation}`, s ? `Rivalität: ${s.rounds} Runden, ${s.wins} Siege, ${s.losses} Niederlagen` : ""].filter(Boolean).join("\n"),
		children: o.join(" · ")
	});
}
function et({ store: e, entry: t, pinnedId: n, saving: r }) {
	let i = n === t.id, a = r === t.role;
	return /* @__PURE__ */ (0, H.jsx)("button", {
		type: "button",
		className: "sb-guild-pin" + (i ? " is-pinned" : ""),
		"aria-pressed": i,
		disabled: a,
		title: i ? `Rolle ${t.role} wieder der Automatik überlassen` : `Rolle ${t.role} auf ${t.name} pinnen`,
		onClick: (n) => {
			n.stopPropagation(), e.setGuildPin?.({
				role: t.role,
				identityId: i ? null : t.id
			});
		},
		children: a ? "…" : i ? "Auto" : "Pin"
	});
}
function tt({ store: e }) {
	let t = V(e, (e) => e.guild), n = V(e, (e) => !!e.guildLoading), r = V(e, (e) => e.guildError || ""), i = V(e, (e) => e.guildSaving || null), a = t?.identities || [], o = t?.team || [], s = t?.selection?.pins || {}, c = Number(t?.teamSize) || 12, l = (0, _.useMemo)(() => be(a.map((e) => ({
		id: e.id,
		role: e.role
	}))), [a]), u = (0, _.useMemo)(() => {
		let e = new Set(o.map((e) => e.id));
		for (let t of Object.values(s)) t && e.add(t);
		return [...e].slice(0, 12);
	}, [o, s]), d = /* @__PURE__ */ (0, H.jsxs)("div", {
		className: "sb-head",
		children: [/* @__PURE__ */ (0, H.jsx)("span", { children: "GILDE" }), /* @__PURE__ */ (0, H.jsx)("span", {
			className: "sb-guild-count",
			children: t ? `Pool ${a.length} · Team ${o.length}/${c}` : r ? "nicht lesbar" : "wird geladen"
		})]
	});
	return r ? /* @__PURE__ */ (0, H.jsxs)("div", {
		className: "sb-section sb-guild",
		children: [d, /* @__PURE__ */ (0, H.jsxs)("p", {
			className: "sb-guild-empty",
			children: [
				"Gilde nicht lesbar: ",
				Ze(r, 120),
				" ",
				/* @__PURE__ */ (0, H.jsx)("button", {
					type: "button",
					className: "sb-guild-pin",
					onClick: () => e.loadGuild?.(),
					children: "Erneut laden"
				})
			]
		})]
	}) : !t || n && !a.length ? /* @__PURE__ */ (0, H.jsxs)("div", {
		className: "sb-section sb-guild",
		children: [d, /* @__PURE__ */ (0, H.jsx)("p", {
			className: "sb-guild-empty",
			children: "Gilde lädt …"
		})]
	}) : a.length ? /* @__PURE__ */ (0, H.jsxs)("div", {
		className: "sb-section sb-guild",
		children: [
			d,
			/* @__PURE__ */ (0, H.jsxs)("div", {
				className: "sb-guild-team",
				"aria-label": "Gilden-Team",
				children: [o.map((t) => {
					let n = s[t.role] || null;
					return /* @__PURE__ */ (0, H.jsxs)("div", {
						className: "sb-guild-member" + (n === t.id ? " is-pinned" : ""),
						title: [
							`${t.name} · ${t.roleLabel || t.role}`,
							`XP ${t.xp} · Level ${t.level}`,
							`Router ${t.router?.valid || 0}/${t.router?.attempts || 0}`,
							Qe(t) ? `Skills: ${Qe(t)}` : "",
							t.latest?.status || t.idle || ""
						].filter(Boolean).join("\n"),
						children: [
							/* @__PURE__ */ (0, H.jsx)("span", {
								className: "sb-guild-face",
								children: /* @__PURE__ */ (0, H.jsx)("img", {
									src: he(l.get(t.id) || "runner"),
									alt: "",
									width: 17,
									height: 17,
									loading: "lazy",
									decoding: "async"
								})
							}),
							/* @__PURE__ */ (0, H.jsxs)("span", {
								className: "sb-guild-copy",
								children: [/* @__PURE__ */ (0, H.jsx)("b", { children: t.name }), /* @__PURE__ */ (0, H.jsxs)("small", { children: [
									Ze(t.roleLabel || t.role, 22),
									" · Lv ",
									t.level
								] })]
							}),
							/* @__PURE__ */ (0, H.jsxs)("span", {
								className: "sb-guild-actions",
								children: [/* @__PURE__ */ (0, H.jsxs)("span", {
									className: "sb-guild-xp",
									children: [t.xp, " EP"]
								}), /* @__PURE__ */ (0, H.jsx)(et, {
									store: e,
									entry: t,
									pinnedId: n,
									saving: i
								})]
							}),
							/* @__PURE__ */ (0, H.jsx)($e, {
								store: e,
								actorId: t.id
							})
						]
					}, t.id);
				}), o.length ? null : /* @__PURE__ */ (0, H.jsx)("p", {
					className: "sb-guild-empty",
					children: "Noch keine Team-Slots. Der Pool wächst, sobald Modelle ausgewählt sind."
				})]
			}),
			/* @__PURE__ */ (0, H.jsxs)("details", {
				className: "sb-guild-pool",
				children: [/* @__PURE__ */ (0, H.jsxs)("summary", { children: ["Pool · ", a.length] }), /* @__PURE__ */ (0, H.jsx)("div", {
					className: "sb-guild-list",
					children: a.map((t) => {
						let n = s[t.role] || null, r = n && n !== t.id ? a.find((e) => e.id === n)?.name || "andere Persona" : "";
						return /* @__PURE__ */ (0, H.jsxs)("div", {
							className: "sb-guild-row" + (t.team ? " is-team" : "") + (n === t.id ? " is-pinned" : ""),
							title: [
								`${t.provider}/${t.model}`,
								`Rolle ${t.roleLabel || t.role} · Ton ${t.toneLabel || t.tone}`,
								`XP ${t.xp} · Router ${t.router?.valid || 0}/${t.router?.attempts || 0}`,
								`${t.stats?.completed || 0} sauber · ${t.stats?.jobs || 0} Aufträge`,
								r ? `Rolle ${t.role} ist auf ${r} gepinnt` : "",
								Qe(t) ? `Skills: ${Qe(t)}` : "",
								t.latest?.stage || t.stage || ""
							].filter(Boolean).join("\n"),
							children: [
								/* @__PURE__ */ (0, H.jsx)("span", {
									className: "sb-guild-face",
									children: /* @__PURE__ */ (0, H.jsx)("img", {
										src: he(l.get(t.id) || "runner"),
										alt: "",
										width: 17,
										height: 17,
										loading: "lazy",
										decoding: "async"
									})
								}),
								/* @__PURE__ */ (0, H.jsxs)("span", {
									className: "sb-guild-copy",
									children: [/* @__PURE__ */ (0, H.jsx)("b", { children: t.name }), /* @__PURE__ */ (0, H.jsx)("small", { children: Ze(t.provider + " / " + t.model, 30) })]
								}),
								/* @__PURE__ */ (0, H.jsxs)("span", {
									className: "sb-guild-actions",
									children: [/* @__PURE__ */ (0, H.jsx)("span", {
										className: "sb-guild-state",
										children: t.team ? "Team" : `Lv ${t.level}`
									}), /* @__PURE__ */ (0, H.jsx)(et, {
										store: e,
										entry: t,
										pinnedId: n,
										saving: i
									})]
								}),
								u.includes(t.id) ? /* @__PURE__ */ (0, H.jsx)($e, {
									store: e,
									actorId: t.id
								}) : null
							]
						}, t.id);
					})
				})]
			})
		]
	}) : /* @__PURE__ */ (0, H.jsxs)("div", {
		className: "sb-section sb-guild",
		children: [d, /* @__PURE__ */ (0, H.jsx)("p", {
			className: "sb-guild-empty",
			children: "Kein Modell im Pool. Unter „Modelle“ auswählen, dann bekommt jedes Modell/Provider-Paar seine Identität."
		})]
	});
}
// factory/web/WorkspaceAdd.jsx
function nt(e) {
	let t = String(e || "").split(/[\\/]/).filter(Boolean);
	return t.length ? t[t.length - 1] : "";
}
function rt(e) {
	return String(e || "").replace(/[^A-Za-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 64);
}
function it(e, t) {
	let n = String(e || "");
	return n.includes("\\") ? `${n.replace(/[\\/]+$/, "")}\\${t}` : `${n.replace(/\/+$/, "")}/${t}`;
}
function at({ store: e, open: t, initialPath: n = "", initialName: r = "", notice: i = "", onClose: a }) {
	let [o, s] = (0, _.useState)("pick"), [c, l] = (0, _.useState)(""), [u, d] = (0, _.useState)({
		path: "",
		parent: null,
		entries: [],
		total: 0,
		truncated: !1
	}), [f, p] = (0, _.useState)(""), [m, h] = (0, _.useState)(""), [g, v] = (0, _.useState)(!1), [y, b] = (0, _.useState)(!0), [x, S] = (0, _.useState)(!1), [C, w] = (0, _.useState)(!1), [T, E] = (0, _.useState)(""), D = (0, _.useRef)(null), O = (0, _.useRef)(null), k = (0, _.useRef)(null), A = (0, _.useRef)(0), j = async (t = "") => {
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
		s("pick"), p(""), b(!0), S(!1), E(""), w(!1), h(rt(r) || ""), v(!1), l(n || "");
		let e = document.activeElement;
		return j(n || ""), requestAnimationFrame(() => D.current?.focus?.()), () => {
			A.current += 1, e?.focus?.();
		};
	}, [t]), !t) return null;
	let M = () => {
		u.path && (p(u.path), h((e) => g && e.trim() ? e : rt(nt(u.path))), s("confirm"), requestAnimationFrame(() => O.current?.focus?.()));
	}, ee = (e) => {
		if (e.key === "Escape") {
			a?.();
			return;
		}
		if (e.key !== "Tab") return;
		let t = [...k.current?.querySelectorAll("button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href]") || []].filter((e) => e.offsetParent !== null);
		if (!t.length) return;
		let n = t[0], r = t[t.length - 1];
		e.shiftKey && document.activeElement === n ? (e.preventDefault(), r.focus()) : !e.shiftKey && document.activeElement === r && (e.preventDefault(), n.focus());
	}, N = (e = null) => {
		let t = String(e ?? D.current?.value ?? c ?? "").trim();
		t && t !== u.path && j(t);
	};
	return /* @__PURE__ */ (0, H.jsx)("div", {
		className: "workspace-overlay",
		id: "workspace-add",
		role: "dialog",
		"aria-modal": "true",
		"aria-labelledby": "workspace-add-title",
		onClick: (e) => {
			e.target.id === "workspace-add" && a?.();
		},
		onKeyDown: ee,
		children: /* @__PURE__ */ (0, H.jsxs)("div", {
			className: "workspace-window",
			ref: k,
			children: [/* @__PURE__ */ (0, H.jsxs)("header", { children: [/* @__PURE__ */ (0, H.jsxs)("div", { children: [/* @__PURE__ */ (0, H.jsx)("span", {
				className: "label",
				children: "Workspace-Registry"
			}), /* @__PURE__ */ (0, H.jsx)("h2", {
				id: "workspace-add-title",
				children: o === "pick" ? "Ordner auswählen" : "Workspace bestätigen"
			})] }), /* @__PURE__ */ (0, H.jsx)("button", {
				className: "ghost",
				type: "button",
				onClick: () => a?.(),
				"aria-label": "Workspace-Dialog schließen",
				children: "esc"
			})] }), o === "pick" ? /* @__PURE__ */ (0, H.jsxs)("div", {
				className: "workspace-body",
				children: [
					/* @__PURE__ */ (0, H.jsx)("p", {
						className: "workspace-hint",
						children: "Wähle einen Ordner im serverseitigen Baum dieses Rechners. Der Pfad wird erst nach der Bestätigung registriert; bestehende Rechte und Schreibgrenzen bleiben unverändert."
					}),
					i ? /* @__PURE__ */ (0, H.jsx)("p", {
						className: "workspace-notice",
						role: "status",
						children: i
					}) : null,
					/* @__PURE__ */ (0, H.jsxs)("div", {
						className: "workspace-pathrow",
						children: [/* @__PURE__ */ (0, H.jsx)("input", {
							ref: D,
							id: "workspace-path",
							"aria-label": "Ordnerpfad",
							value: c,
							onChange: (e) => l(e.target.value),
							onKeyDown: (e) => {
								e.key === "Enter" && N(e.currentTarget.value);
							},
							placeholder: "Absoluter Pfad, z. B. C:\\\\Projekte\\\\Mein-Projekt",
							spellCheck: "false",
							autoComplete: "off"
						}), /* @__PURE__ */ (0, H.jsx)("button", {
							className: "ghost",
							type: "button",
							onClick: () => N(),
							disabled: C,
							children: "Öffnen"
						})]
					}),
					/* @__PURE__ */ (0, H.jsxs)("div", {
						className: "workspace-crumbs",
						children: [/* @__PURE__ */ (0, H.jsx)("button", {
							className: "ghost",
							type: "button",
							disabled: C || !u.parent,
							onClick: () => j(u.parent),
							children: "↑ übergeordnet"
						}), /* @__PURE__ */ (0, H.jsx)("span", {
							className: "workspace-current",
							title: u.path,
							children: u.path || "—"
						})]
					}),
					/* @__PURE__ */ (0, H.jsx)("div", {
						className: "workspace-dirlist",
						"aria-label": "Unterordner",
						children: u.entries.length ? u.entries.map((e) => /* @__PURE__ */ (0, H.jsxs)("button", {
							type: "button",
							className: "workspace-dir",
							disabled: C,
							onClick: () => j(it(u.path, e)),
							title: e,
							children: [/* @__PURE__ */ (0, H.jsx)("span", {
								"aria-hidden": "true",
								children: "▸"
							}), /* @__PURE__ */ (0, H.jsx)("span", { children: e })]
						}, e)) : /* @__PURE__ */ (0, H.jsx)("div", {
							className: "workspace-empty",
							children: C ? "Lese Ordner …" : "Keine Unterordner"
						})
					}),
					u.truncated ? /* @__PURE__ */ (0, H.jsxs)("p", {
						className: "workspace-hint",
						children: [
							"Nur die ersten ",
							u.entries.length,
							" von ",
							u.total,
							" Ordnern werden angezeigt."
						]
					}) : null,
					T ? /* @__PURE__ */ (0, H.jsx)("p", {
						className: "workspace-error",
						role: "alert",
						children: T
					}) : null,
					/* @__PURE__ */ (0, H.jsxs)("div", {
						className: "workspace-actions",
						children: [/* @__PURE__ */ (0, H.jsx)("button", {
							type: "button",
							className: "ghost",
							onClick: () => a?.(),
							children: "Abbrechen"
						}), /* @__PURE__ */ (0, H.jsx)("button", {
							type: "button",
							className: "primary",
							disabled: C || !u.path,
							onClick: M,
							children: "Diesen Ordner wählen"
						})]
					})
				]
			}) : /* @__PURE__ */ (0, H.jsxs)("div", {
				className: "workspace-body",
				children: [
					/* @__PURE__ */ (0, H.jsx)("p", {
						className: "workspace-hint",
						children: "Der Ordner wird als erlaubter Workspace registriert. Der Pfad ist danach serverseitig gebunden; die Auswahl in der Sidebar zeigt nur Name und Modus."
					}),
					/* @__PURE__ */ (0, H.jsxs)("div", {
						className: "workspace-review",
						id: "workspace-review",
						children: [/* @__PURE__ */ (0, H.jsx)("span", {
							className: "workspace-review-label",
							children: "Ordner"
						}), /* @__PURE__ */ (0, H.jsx)("code", { children: f })]
					}),
					/* @__PURE__ */ (0, H.jsxs)("label", {
						className: "workspace-field",
						htmlFor: "workspace-name",
						children: [/* @__PURE__ */ (0, H.jsx)("span", { children: "Projekt / Label" }), /* @__PURE__ */ (0, H.jsx)("input", {
							ref: O,
							id: "workspace-name",
							value: m,
							onChange: (e) => {
								v(!0), h(rt(e.target.value));
							},
							maxLength: 64,
							placeholder: "z. B. Mein-Projekt",
							autoComplete: "off"
						})]
					}),
					/* @__PURE__ */ (0, H.jsxs)("label", {
						className: "workspace-check",
						children: [/* @__PURE__ */ (0, H.jsx)("input", {
							type: "checkbox",
							checked: y,
							onChange: (e) => {
								b(e.target.checked), e.target.checked && S(!1);
							}
						}), /* @__PURE__ */ (0, H.jsx)("span", { children: "Nur lesen (empfohlen)" })]
					}),
					y ? null : /* @__PURE__ */ (0, H.jsxs)("label", {
						className: "workspace-check workspace-write",
						children: [/* @__PURE__ */ (0, H.jsx)("input", {
							type: "checkbox",
							checked: x,
							onChange: (e) => S(e.target.checked)
						}), /* @__PURE__ */ (0, H.jsx)("span", { children: "Ich bestätige Schreibzugriff auf diesen Ordner. Agenten dürfen dort nur mit der Rollen- und Freigabeprüfung schreiben." })]
					}),
					T ? /* @__PURE__ */ (0, H.jsx)("p", {
						className: "workspace-error",
						role: "alert",
						children: T
					}) : null,
					/* @__PURE__ */ (0, H.jsxs)("div", {
						className: "workspace-actions",
						children: [/* @__PURE__ */ (0, H.jsx)("button", {
							type: "button",
							className: "ghost",
							onClick: () => s("pick"),
							children: "Zurück"
						}), /* @__PURE__ */ (0, H.jsx)("button", {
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
var ot = 6, st = 8;
function ct(e) {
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
function lt(e) {
	let t = e.dataTransfer;
	if (!t) return "";
	let n = t.items?.[0];
	return String(n?.webkitGetAsEntry?.()?.name || t.files?.[0]?.name || "");
}
function ut() {
	return /* @__PURE__ */ (0, H.jsx)("svg", {
		width: "14",
		height: "14",
		viewBox: "0 0 16 16",
		fill: "none",
		"aria-hidden": "true",
		children: /* @__PURE__ */ (0, H.jsx)("path", {
			d: "M1.8 4.2A1.4 1.4 0 0 1 3.2 2.8h3l1.3 1.4h5.3a1.4 1.4 0 0 1 1.4 1.4v6.2a1.4 1.4 0 0 1-1.4 1.4H3.2a1.4 1.4 0 0 1-1.4-1.4V4.2Z",
			stroke: "currentColor",
			strokeWidth: "1.35",
			strokeLinejoin: "round"
		})
	});
}
function dt() {
	return /* @__PURE__ */ (0, H.jsxs)("svg", {
		width: "14",
		height: "14",
		viewBox: "0 0 16 16",
		fill: "none",
		"aria-hidden": "true",
		children: [/* @__PURE__ */ (0, H.jsx)("circle", {
			cx: "8",
			cy: "8",
			r: "5.5",
			stroke: "currentColor",
			strokeWidth: "1.35"
		}), /* @__PURE__ */ (0, H.jsx)("path", {
			d: "M8 5v3l2 1.2",
			stroke: "currentColor",
			strokeWidth: "1.35",
			strokeLinecap: "round",
			strokeLinejoin: "round"
		})]
	});
}
function ft({ store: e }) {
	let { sessions: t, jobs: n, workspaces: r, selectedSessionId: i, selectedWorkspace: a, projectLabel: o, connection: s, qualityTier: c } = V(e, (e) => ({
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
	]), u = (0, _.useMemo)(() => t.filter((e) => e.state === "active"), [t]), d = (0, _.useMemo)(() => t.filter((e) => e.state !== "active"), [t]), [f, p] = (0, _.useState)({
		projects: !1,
		active: !1
	}), m = f.projects ? l : l.slice(0, ot), h = f.active ? u : u.slice(0, st), g = (e) => p((t) => ({
		...t,
		[e]: !t[e]
	})), v = (e, t, n) => t > n ? /* @__PURE__ */ (0, H.jsx)("button", {
		type: "button",
		className: "sb-more",
		"aria-expanded": f[e] ? "true" : "false",
		onClick: () => g(e),
		children: Ke(f[e], t)
	}) : null, [y, b] = (0, _.useState)(!1), [x, S] = (0, _.useState)(!1), [C, w] = (0, _.useState)({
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
	let T = (e = {}) => {
		w({
			path: e.path || "",
			name: e.name || "",
			notice: e.notice || ""
		}), S(!0);
	}, E = (e) => {
		e.preventDefault(), b(!1);
		let t = ct(e), n = lt(e);
		T({
			path: t,
			name: n,
			notice: t ? "Ordner erkannt. Prüfe Pfad und Modus und bestätige die Registrierung." : "Der Browser verrät beim Ziehen keinen absoluten Pfad. Wähle den Ordner im Baum; der Name ist bereits eingetragen."
		});
	}, D = (0, _.useMemo)(() => {
		let e = /* @__PURE__ */ new Set();
		for (let t of n) t.sessionId && (t.state === "running" || t.state === "waiting" || t.state === "queued") && e.add(t.sessionId);
		return e;
	}, [n]), O = () => {
		e.setMonitorTab("sessions"), requestAnimationFrame(() => {
			document.getElementById("chat-name")?.focus();
		});
	}, k = (n) => {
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
	}, A = s?.state || "reconnecting", j = A === "live" ? c === "full" ? 4 : 3 : A === "stale" ? 2 : 1;
	return /* @__PURE__ */ (0, H.jsxs)("aside", {
		className: "sidebar",
		"aria-label": "Workspace und Sessions",
		children: [
			/* @__PURE__ */ (0, H.jsxs)("div", {
				className: "sidebar-scroll",
				children: [
					/* @__PURE__ */ (0, H.jsxs)("div", {
						className: "sb-section",
						children: [
							/* @__PURE__ */ (0, H.jsxs)("div", {
								className: "sb-head",
								children: [/* @__PURE__ */ (0, H.jsxs)("span", { children: ["PROJEKTE", /* @__PURE__ */ (0, H.jsxs)("small", { children: ["Werkstatt · ", l.length] })] }), /* @__PURE__ */ (0, H.jsx)("button", {
									type: "button",
									className: "sb-plus",
									title: "Workspace hinzufügen",
									onClick: () => T(),
									children: "+"
								})]
							}),
							/* @__PURE__ */ (0, H.jsxs)("div", {
								className: "sb-drop" + (y ? " is-over" : ""),
								onDragOver: (e) => {
									e.preventDefault(), b(!0);
								},
								onDragLeave: () => b(!1),
								onDrop: E,
								onClick: () => T(),
								role: "button",
								tabIndex: 0,
								onKeyDown: (e) => {
									(e.key === "Enter" || e.key === " ") && (e.preventDefault(), T());
								},
								title: "Ordner hierher ziehen oder im Ordnerbaum wählen",
								children: [/* @__PURE__ */ (0, H.jsx)("span", {
									className: "sb-drop-icon",
									"aria-hidden": "true",
									children: "＋"
								}), /* @__PURE__ */ (0, H.jsx)("span", { children: "Workspace hinzufügen" })]
							}),
							/* @__PURE__ */ (0, H.jsxs)("div", {
								className: "sb-list",
								children: [m.map((t) => /* @__PURE__ */ (0, H.jsxs)("div", {
									className: "sb-item" + (t.active ? " is-active" : "") + (t.disabled ? " is-disabled" : ""),
									title: `${t.label} (${t.meta}${t.reason ? " · " + t.reason : ""})`,
									children: [/* @__PURE__ */ (0, H.jsxs)("button", {
										type: "button",
										className: "sb-main",
										disabled: t.disabled,
										"aria-disabled": t.disabled || void 0,
										onClick: () => k(t),
										children: [
											/* @__PURE__ */ (0, H.jsx)("span", {
												className: "sb-icon",
												children: /* @__PURE__ */ (0, H.jsx)(ut, {})
											}),
											/* @__PURE__ */ (0, H.jsx)("span", {
												className: "sb-text",
												children: /* @__PURE__ */ (0, H.jsx)("span", {
													className: "sb-title",
													children: t.label
												})
											}),
											t.active ? /* @__PURE__ */ (0, H.jsx)("span", {
												className: "sb-spark",
												"aria-hidden": "true",
												children: "✦"
											}) : null
										]
									}), t.removable ? /* @__PURE__ */ (0, H.jsx)("span", {
										className: "sb-session-actions",
										children: /* @__PURE__ */ (0, H.jsx)("button", {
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
								}, t.key)), v("projects", l.length, ot)]
							})
						]
					}),
					/* @__PURE__ */ (0, H.jsx)(tt, { store: e }),
					/* @__PURE__ */ (0, H.jsxs)("div", {
						className: "sb-section",
						children: [/* @__PURE__ */ (0, H.jsxs)("div", {
							className: "sb-head",
							children: [/* @__PURE__ */ (0, H.jsxs)("span", { children: ["SESSIONS", /* @__PURE__ */ (0, H.jsxs)("small", { children: ["Kapitel · ", u.length] })] }), /* @__PURE__ */ (0, H.jsx)("button", {
								type: "button",
								className: "sb-plus",
								title: "Neue Session anlegen",
								onClick: O,
								children: "+"
							})]
						}), /* @__PURE__ */ (0, H.jsxs)("div", {
							className: "sb-list",
							children: [h.length ? h.map((t) => {
								let n = t.id === i, r = D.has(t.id), a = Number(t.jobs || 0);
								return /* @__PURE__ */ (0, H.jsxs)("div", {
									className: "sb-item sb-session" + (n ? " is-active" : "") + (r ? " is-live" : ""),
									children: [/* @__PURE__ */ (0, H.jsxs)("button", {
										type: "button",
										className: "sb-main",
										onClick: () => e.selectSession(t.id),
										title: `${t.name}${t.project ? " · " + t.project : ""}`,
										"aria-current": n ? "true" : void 0,
										children: [
											/* @__PURE__ */ (0, H.jsx)("span", {
												className: "sb-icon",
												children: /* @__PURE__ */ (0, H.jsx)(dt, {})
											}),
											/* @__PURE__ */ (0, H.jsxs)("span", {
												className: "sb-text",
												children: [/* @__PURE__ */ (0, H.jsx)("span", {
													className: "sb-title",
													children: t.name
												}), /* @__PURE__ */ (0, H.jsx)("span", {
													className: "sb-sub",
													children: a === 1 ? "1 Auftrag" : `${a} Aufträge`
												})]
											}),
											r ? /* @__PURE__ */ (0, H.jsxs)("span", {
												className: "sb-bars",
												"aria-hidden": "true",
												children: [
													/* @__PURE__ */ (0, H.jsx)("i", {}),
													/* @__PURE__ */ (0, H.jsx)("i", {}),
													/* @__PURE__ */ (0, H.jsx)("i", {})
												]
											}) : null
										]
									}), /* @__PURE__ */ (0, H.jsx)("span", {
										className: "sb-session-actions",
										children: /* @__PURE__ */ (0, H.jsx)("button", {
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
							}) : /* @__PURE__ */ (0, H.jsx)("div", {
								className: "sb-empty",
								children: "Keine aktive Session"
							}), v("active", u.length, st)]
						})]
					}),
					/* @__PURE__ */ (0, H.jsxs)("div", {
						className: "sb-section",
						children: [/* @__PURE__ */ (0, H.jsx)("div", {
							className: "sb-head",
							children: /* @__PURE__ */ (0, H.jsxs)("span", { children: ["ARCHIV", /* @__PURE__ */ (0, H.jsxs)("small", { children: ["Chronik · ", d.length] })] })
						}), /* @__PURE__ */ (0, H.jsx)("div", {
							className: "sb-list",
							children: d.length ? d.map((t) => {
								let n = Oe(t);
								return /* @__PURE__ */ (0, H.jsxs)("div", {
									className: "sb-item sb-archiv" + (t.id === i ? " is-active" : ""),
									children: [/* @__PURE__ */ (0, H.jsxs)("button", {
										type: "button",
										className: "sb-main",
										onClick: () => e.selectSession(t.id),
										title: `${t.name} · ${n}`,
										"aria-current": t.id === i ? "true" : void 0,
										children: [/* @__PURE__ */ (0, H.jsx)("span", {
											className: "sb-icon",
											children: /* @__PURE__ */ (0, H.jsx)(dt, {})
										}), /* @__PURE__ */ (0, H.jsxs)("span", {
											className: "sb-text",
											children: [/* @__PURE__ */ (0, H.jsx)("span", {
												className: "sb-title",
												children: t.name
											}), /* @__PURE__ */ (0, H.jsx)("span", {
												className: "sb-sub",
												children: n
											})]
										})]
									}), /* @__PURE__ */ (0, H.jsxs)("span", {
										className: "sb-session-actions",
										children: [/* @__PURE__ */ (0, H.jsx)("button", {
											type: "button",
											className: "sb-act",
											title: "Wiederherstellen",
											"aria-label": `${t.name} wiederherstellen`,
											onClick: (n) => {
												n.stopPropagation(), e.restoreArchivedSession(t.id);
											},
											children: "↺"
										}), /* @__PURE__ */ (0, H.jsx)("button", {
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
							}) : /* @__PURE__ */ (0, H.jsx)("div", {
								className: "sb-empty",
								children: "Archiv leer"
							})
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, H.jsx)(at, {
				store: e,
				open: x,
				initialPath: C.path,
				initialName: C.name,
				notice: C.notice,
				onClose: () => S(!1)
			}),
			/* @__PURE__ */ (0, H.jsxs)("button", {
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
				children: [/* @__PURE__ */ (0, H.jsx)("span", {
					className: "sb-github-mark",
					"aria-hidden": "true",
					children: "⌥"
				}), "GitHub-Verbindung"]
			}),
			/* @__PURE__ */ (0, H.jsxs)("button", {
				type: "button",
				id: "sb-perf-open",
				className: "sb-status-card",
				"data-state": A,
				onClick: () => e.openPerfDossier("sb-perf-open"),
				title: "Verbindung zum Daemon · Gilden-Puls · Leistung & Qualitätsstufen öffnen",
				children: [/* @__PURE__ */ (0, H.jsxs)("div", {
					className: "sb-status-left",
					children: [/* @__PURE__ */ (0, H.jsx)("span", {
						className: "sb-status-kicker",
						children: "Verbindung"
					}), /* @__PURE__ */ (0, H.jsxs)("span", {
						className: "sb-status-val",
						children: [/* @__PURE__ */ (0, H.jsx)("i", {
							className: "sb-status-dot",
							"aria-hidden": "true"
						}), Ve(A)]
					})]
				}), /* @__PURE__ */ (0, H.jsx)("div", {
					className: "sb-signal",
					"aria-hidden": "true",
					children: [
						1,
						2,
						3,
						4
					].map((e) => /* @__PURE__ */ (0, H.jsx)("span", { className: e <= j ? "on" : "" }, e))
				})]
			})
		]
	});
}
// factory/ui/characters.js
var pt = {
	orchestrator: "SH",
	"department-manager": "AO"
};
function mt(e, t = null) {
	let n = String(e || ""), r = n.replace(/[^a-z0-9]/gi, "");
	return {
		role: n,
		name: R(n),
		glyph: pt[n] || (r.slice(0, 2) || "??").toUpperCase(),
		accent: _e(n),
		portrait: t ? he(t) : ge(n)
	};
}
// factory/ui/graph-geometry.js
var ht = 1060, gt = {
	dx: 800,
	dy: 280
}, _t = {
	px: 975,
	py: 280
}, vt = [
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
function yt(e, t) {
	return t || e > .9 ? "bad" : e > .6 ? "warm" : "signal";
}
function bt(e) {
	return 1.4 + Math.min(6, Math.max(0, Math.log10((e || 0) + 10) - .6));
}
function xt(e, t = 26) {
	let n = String(e || "").replace(/\s+/g, " ").trim();
	return n ? n.length > t ? n.slice(0, t - 1).trimEnd() + "…" : n : "";
}
var St = /* @__PURE__ */ new Set([
	"orchestrator",
	"department-manager",
	"team-lead"
]), Ct = /* @__PURE__ */ new Set([
	"crosscheck",
	"test-agent",
	"static-analyst",
	"reviewer",
	"auditor"
]);
function wt(e) {
	let t = 0x811c9dc5, n = String(e || "");
	for (let e = 0; e < n.length; e += 1) t ^= n.charCodeAt(e), t = Math.imul(t, 16777619);
	return t >>> 0;
}
function Tt({ nodes: e = [], jobs: t = [], pairs: n = /* @__PURE__ */ new Map(), runningRoles: r = /* @__PURE__ */ new Set(), pingState: i = /* @__PURE__ */ new Map(), roleOfJob: a = /* @__PURE__ */ new Map(), nodeOfRole: o = /* @__PURE__ */ new Map() } = {}) {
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
	for (let t of e) (St.has(t.role) || d.has(t.role) && !f.has(t.role)) && m.set(t.role, 1);
	for (let t = 0; t < Math.min(6, e.length); t += 1) for (let [e, t] of d) {
		let n = m.get(e) || 1;
		for (let e of t) {
			let t = Math.min(3, n + 1);
			t > (m.get(e) || 0) && m.set(e, t);
		}
	}
	for (let t of e) {
		let e = m.get(t.role) || (St.has(t.role) ? 1 : Ct.has(t.role) ? 3 : 2);
		c.set(t.id, e);
	}
	let h = t.filter((e) => [
		"queued",
		"running",
		"waiting"
	].includes(String(e.state || ""))).length, g = !!(n && n.size);
	if (!p && h <= 1 && !g && t.length <= 1) return e.forEach((e, t) => {
		let n = vt[t % vt.length];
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
			let o = wt(t.id + ":" + t.role), c = r.has(t.role) ? 9 : i.get(t.role) === "open" ? -7 : 0, u = (o % 5 - 2) * 1.25, d = (Math.floor(o / 5) % 7 - 3) * 1.5;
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
// factory/ui/l4-phases.js
function Et(e) {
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
function Dt(e = []) {
	let t = {
		queued: 0,
		running: 0,
		waiting: 0,
		verifying: 0,
		terminal: 0
	};
	for (let n of e || []) {
		let e = Et(n);
		t[e.id] = (t[e.id] || 0) + 1;
	}
	return t;
}
// docs/agent-assets/manifest.js
var Ot = Object.freeze({
	shinon: "Planung, Delegation, Überblick",
	vannon: "Richtung, Scope, Umsetzung",
	lhytaria: "Präzise Änderungen, Patch-Disziplin",
	lillith: "Adversariales Review, Risiko, Gegenprobe",
	jenova: "Unabhängiger Belegabgleich"
}), kt = Object.freeze({
	shinon: "orchestrierung",
	vannon: "betreiber",
	lhytaria: "änderung",
	lillith: "gegenprobe",
	jenova: "beleg"
}), At = Object.freeze({
	version: 1,
	generated: "2026-12-08",
	source: "Freebuff Bild-API, Referenzbanner docs/banners/characters/*.webp",
	stateDir: "states",
	sheetDir: "sheets",
	statePx: 384,
	sheets: Object.freeze({ anim: Object.freeze({
		cell: 160,
		columns: 4,
		rows: 2,
		gutter: 4,
		width: 660,
		height: 332
	}) }),
	agents: Object.freeze(te.map((e) => Object.freeze({
		id: e.id,
		name: e.name,
		perspective: e.perspective,
		tagline: Ot[e.id],
		accent: e.accent,
		plate: kt[e.id],
		...Ce[e.role] ? { avatar: Object.freeze({
			role: e.role,
			stateMachine: !0
		}) } : {}
	})))
}), jt = Object.freeze([
	Object.freeze({
		id: "idle",
		health: "idle",
		label: "ruht",
		hex: "#a19280",
		order: 5,
		note: "bereit im Atelier"
	}),
	Object.freeze({
		id: "active",
		health: "running",
		label: "schmiedet",
		hex: "#d7ff3f",
		order: 0,
		note: "arbeitet an einem Auftrag"
	}),
	Object.freeze({
		id: "review",
		health: "verifying",
		label: "wägt ab",
		hex: "#78c8ff",
		order: 1,
		note: "prüft Ergebnis oder Ping"
	}),
	Object.freeze({
		id: "waiting",
		health: "waiting",
		label: "harrt",
		hex: "#ffb84d",
		order: 2,
		note: "wartet auf Queue, Kindjob oder Abruf"
	}),
	Object.freeze({
		id: "failed",
		health: "failed",
		label: "gescheitert",
		hex: "#ff6259",
		order: 3,
		note: "Auftrag fehlgeschlagen oder blockiert"
	}),
	Object.freeze({
		id: "done",
		health: "healthy",
		label: "gestärkt",
		hex: "#6ef7c8",
		order: 4,
		note: "sauber abgeschlossen"
	})
]);
Object.freeze([
	Object.freeze({
		id: "breathe",
		label: "Atemzug",
		from: "idle",
		kind: "sheet",
		row: 0,
		frames: Object.freeze([
			Object.freeze({
				scale: 1,
				dx: 0,
				dy: 0,
				brightness: 1
			}),
			Object.freeze({
				scale: 1.022,
				dx: 0,
				dy: -5,
				brightness: 1.02
			}),
			Object.freeze({
				scale: 1.008,
				dx: 0,
				dy: -2,
				brightness: 1.01
			}),
			Object.freeze({
				scale: 1,
				dx: 0,
				dy: 3,
				brightness: .985
			})
		]),
		fps: 2.4,
		loop: !0,
		trigger: "Zustand ruht, keine laufende Arbeit",
		production: "Bühnenknoten 60 px, Dossier 46 px, Avatar 22 px"
	}),
	Object.freeze({
		id: "work",
		label: "Arbeitspuls",
		from: "active",
		kind: "sheet",
		row: 1,
		frames: Object.freeze([
			Object.freeze({
				scale: 1.012,
				dx: -2,
				dy: 0,
				brightness: 1
			}),
			Object.freeze({
				scale: 1.028,
				dx: -3,
				dy: -3,
				brightness: 1.05
			}),
			Object.freeze({
				scale: 1.016,
				dx: -1,
				dy: -1,
				brightness: 1.03
			}),
			Object.freeze({
				scale: 1.004,
				dx: 0,
				dy: 1,
				brightness: .99
			})
		]),
		fps: 4,
		loop: !0,
		trigger: "Zustand schmiedet (Job läuft)",
		production: "Bühnenknoten, Live-Aktivitätskarte"
	}),
	Object.freeze({
		id: "wait",
		label: "Warten",
		from: "waiting",
		kind: "css",
		durationMs: 6400,
		loop: !0,
		trigger: "Zustand harrt",
		production: "Bühnenknoten: 1,6° Neigung, 2 px Schwebe, Amber-Puls am Ring"
	}),
	Object.freeze({
		id: "weigh",
		label: "Abwägen",
		from: "review",
		kind: "css",
		durationMs: 3200,
		loop: !0,
		trigger: "Zustand wägt ab",
		production: "Bühnenknoten: Scanlinie über dem Porträt, Ringfarbe Sky"
	}),
	Object.freeze({
		id: "fail",
		label: "Bruch",
		from: "failed",
		kind: "css",
		durationMs: 420,
		loop: !1,
		trigger: "Zustand gescheitert (einmalig beim Übergang)",
		production: "Bühnenknoten: 3 px Shake, roter Ringblitz, dann Stillstand"
	}),
	Object.freeze({
		id: "hold",
		label: "Abschluss",
		from: "done",
		kind: "css",
		durationMs: 900,
		loop: !1,
		trigger: "Zustand gestärkt (einmalig beim Übergang)",
		production: "Bühnenknoten: grüner Ring, einmaliger Halo, kein Dauerleuchten"
	}),
	Object.freeze({
		id: "enter",
		label: "Auftritt",
		from: "idle",
		kind: "css",
		durationMs: 320,
		loop: !1,
		trigger: "Knoten erscheint oder Ansicht wechselt",
		production: "Bühnenknoten: 6 px Rise + Fade, gestaffelt nach Slot"
	})
]);
function Mt(e) {
	return jt.find((t) => t.id === e) || jt[0];
}
function Nt(e) {
	return At.agents.find((t) => t.id === e) || At.agents[0];
}
var Pt = "shinon";
function Ft(e, t) {
	return String(e || "") === "shinon" ? `/ui/state-${Pt}-${jt.some((e) => e.id === t) ? String(t) : "idle"}-cut.png` : null;
}
function It(e = Pt) {
	return `/ui/agent-${String(e || "shinon")}.png`;
}
// factory/web/Avatar.jsx
var Lt = Object.freeze({
	running: "active",
	verifying: "review",
	healthy: "done",
	blocked: "failed",
	queued: "waiting"
});
function Rt(e) {
	let t = String(e || "idle");
	return Lt[t] || t;
}
function zt({ role: e, state: t = "idle", size: n = 22 }) {
	let r = String(e ?? ""), i = Se(r), a = i?.id === "shinon" ? Nt(i.id) : null, o = a ? Rt(t) : null, s = (0, _.useMemo)(() => {
		let e = [];
		if (a) {
			let t = Ft(a.id, o);
			t && e.push(t), e.push(It(a.id));
		}
		return e.push(ge(r)), [...new Set(e)];
	}, [
		r,
		a,
		o
	]), [c, l] = (0, _.useState)(0);
	(0, _.useEffect)(() => {
		l(0);
	}, [s]);
	let u = s[Math.min(c, s.length - 1)] || ge(r), d = a ? `${a.name} · ${Mt(o).label}` : r, f = _e(r);
	return /* @__PURE__ */ (0, H.jsx)("span", {
		className: "avatar" + (n < 22 ? " sm" : ""),
		style: {
			"--ring": f,
			width: `${n}px`,
			height: `${n}px`
		},
		title: d,
		"data-persona": a?.name || void 0,
		"data-state": o || void 0,
		"data-fallback": c > 0 ? "portrait" : void 0,
		children: /* @__PURE__ */ (0, H.jsx)("img", {
			src: u,
			alt: "",
			width: n,
			height: n,
			loading: "lazy",
			decoding: "async",
			onError: () => l((e) => Math.min(e + 1, s.length - 1))
		})
	});
}
// factory/ui/job-report.js
var Bt = Object.freeze([
	{
		id: "kurz",
		label: "Kurzbericht",
		hint: "Ergebnis, Eckdaten, Belege"
	},
	{
		id: "chronik",
		label: "Chronik",
		hint: "Auftrag, Verlauf, Ergebnis, Belege"
	},
	{
		id: "bulletin",
		label: "Bulletin",
		hint: "Meldung mit klaren Punkten"
	}
]), Vt = Object.freeze({
	tone: "sachlich",
	structure: "kurz",
	note: "",
	sound: !0
});
function U(e) {
	let t = ye(e);
	return {
		name: t.name,
		perspective: t.perspective || t.name,
		portraitRole: t.canonicalRole,
		tone: B(e)
	};
}
var Ht = Object.freeze({
	orchestrator: Object.freeze({
		id: "orchestrator",
		role: "orchestrator",
		roleTitle: "Die Orchestratorin",
		...U("orchestrator"),
		aliases: ve("orchestrator"),
		aspect: "Lage und Entscheidung",
		priority: "Zusammenhang vor Tempo",
		layout: "lageplan",
		voice: "bestimmt, knapp, ordnend",
		kicker: "Lageplan",
		paperLabel: "Lagebericht",
		stamp: "Faden gehalten",
		resultTitle: "Die Lage",
		focusTitle: "Der nächste Zug",
		outputs: [
			"Ziel und Scope",
			"Abdeckungsbereiche",
			"Batches",
			"Risiken",
			"Abnahme"
		],
		neverSay: [
			"Wir schauen mal",
			"fertig ohne Abnahme",
			"ich habe selbst implementiert"
		],
		intro: (e, t) => `${e} hat den Faden wieder in der Hand: „${t}“ ist durch.`,
		interim: (e, t) => `${e} hält den Faden: Beim ${t} wurde der Kontext zusammengeführt.`,
		interimFocus: () => "Der Zwischenstand hält die Lage. Die Entscheidung ist noch offen; der nächste Schritt gehört in den laufenden Lauf.",
		focus: ({ status: e, acceptance: t, issues: n }) => e === "failed" || e === "blocked" ? "Der Lauf ist nicht durchgekommen. Die Akte nennt den Status; die Entscheidung bleibt beim Team." : t ? `Die Abnahme ist notiert: ${t}${n.length ? " Offene Punkte bleiben trotzdem auf dem Tisch." : ""}` : "Eine Abnahme steht nicht in der Akte. Das ist keine Kleinigkeit: ohne sie ist „fertig“ nur ein Wort."
	}),
	main: Object.freeze({
		id: "main",
		role: "main",
		roleTitle: "System-Maintainer",
		...U("main"),
		aliases: ve("main"),
		aspect: "Vertrag und Werkbank",
		priority: "Prüfen, freigeben, liefern",
		layout: "werkbank",
		voice: "handwerklich, direkt, knapp",
		kicker: "Werkbank",
		paperLabel: "Werkbankzettel",
		stamp: "Geliefert",
		resultTitle: "Was auf der Bank liegt",
		focusTitle: "Der nächste Handgriff",
		outputs: [
			"Fehlerbild",
			"Ursache",
			"Auswirkung",
			"Freigabestatus",
			"Issue-Meldung"
		],
		neverSay: [
			"fertig ohne Freigabe",
			"getestet ohne Testlauf",
			"alles im Griff"
		],
		intro: (e, t) => `${e} legt es auf die Bank: „${t}“ ist geprüft, aber noch nicht automatisch abgenommen.`,
		interim: (e, t) => `${e} hat den Zwischenstand auf die Werkbank gelegt: ${t}.`,
		interimFocus: () => "Das ist eine Lieferung an den Kontext, nicht an den Kunden. Der Lauf ist noch nicht fertig.",
		focus: ({ evidence: e, issues: t, status: n, acceptance: r }) => n === "failed" || n === "blocked" ? "Die Lieferung ist nicht rausgegangen. Kein schöner Abschluss, aber ein ehrlicher." : r ? e.length ? `Im Contract stehen ${e.length} Beleg${e.length === 1 ? "" : "e"}. ${t.length ? "Offene Punkte sind notiert und nicht weggeredet." : "Keine offenen Punkte im Contract."}` : "Es gibt keinen Beleg im Contract. Die Lieferung steht, der Beweis fehlt." : "Keine Abnahme in der Akte. Dann ist das hier eine Bank, kein Versand."
	}),
	editor: Object.freeze({
		id: "editor",
		role: "editor",
		roleTitle: "Die Edit-Expertin",
		...U("editor"),
		aliases: ve("editor"),
		aspect: "Änderung und Nachprüfung",
		priority: "Nachlesen vor Behaupten",
		layout: "uhrwerk",
		voice: "bestimmt, trocken, gemessen",
		kicker: "Uhrwerk",
		paperLabel: "Messblatt",
		stamp: "Nachgelesen",
		resultTitle: "Der Schnitt",
		focusTitle: "Die Naht",
		outputs: [
			"Änderung (Pfad)",
			"Grund",
			"Nachprüfung",
			"Teststatus",
			"Übergabe"
		],
		neverSay: [
			"getestet ohne Testlauf",
			"alles geprüft",
			"das klingt schön"
		],
		intro: (e, t) => `${e} hat den Schnitt gesetzt: „${t}“. Die Naht ist nachgelesen.`,
		interim: (e, t) => `${e} hat den Zwischenstand geschärft: ${t}.`,
		interimFocus: () => "Die Form ist jetzt kürzer. Ob der Inhalt trägt, entscheidet der nächste Lauf, nicht diese Zusammenfassung.",
		focus: ({ acceptance: e, evidence: t }) => e ? `Die Abnahme lautet: ${e}${t.length ? " Die Belege stehen darunter, nicht im Kleingedruckten." : ""}` : "Die Abnahme fehlt. Ohne sie bleibt die Änderung eine Behauptung mit guter Typografie."
	}),
	"evil-twin": Object.freeze({
		id: "evil-twin",
		role: "evil-twin",
		roleTitle: "Der Evil Twin",
		...U("evil-twin"),
		aliases: ve("evil-twin"),
		aspect: "Risiko und Gegenbeleg",
		priority: "Gegenposition vor Ergebnis",
		layout: "revue",
		voice: "schneidend, trocken, präzise",
		kicker: "Rote Revision",
		paperLabel: "Revisionszettel",
		stamp: "Zerlegt",
		resultTitle: "Der Einwand",
		focusTitle: "Was brechen kann",
		outputs: [
			"Gegenposition",
			"Annahmen",
			"Gegenbelege",
			"billigster Test",
			"Urteil"
		],
		neverSay: [
			"sieht gut aus",
			"keine Risiken",
			"vertrau mir"
		],
		intro: (e, t) => `${e} hat den Entwurf noch einmal auf den Tisch gelegt: „${t}“ ist durch, aber nicht ungeprüft.`,
		interim: (e, t) => `${e} hat den Zwischenstand zerlegt: ${t}.`,
		interimFocus: () => "Eine Kompression ist kein Beweis. Sie kann Belege verlieren, wenn niemand sie nachliest.",
		focus: ({ issues: e }) => e.length ? `Der Einwand steht: ${e.slice(0, 3).join(" · ")}.` : "Kein belegter Einwand im Contract. Das ist kein Freispruch; es heißt nur, dass niemand einen Gegenbeleg eingetragen hat."
	}),
	crosscheck: Object.freeze({
		id: "crosscheck",
		role: "crosscheck",
		roleTitle: "Die Crosscheckerin",
		...U("crosscheck"),
		aliases: ve("crosscheck"),
		aspect: "Beleg und Gegenprobe",
		priority: "Beweis vor Behauptung",
		layout: "pruefblatt",
		voice: "misstrauisch, doppelspurig, prüfend",
		kicker: "Prüfblatt",
		paperLabel: "Prüfblatt",
		stamp: "Gegengeprüft",
		resultTitle: "Befund",
		focusTitle: "Gegenprobe",
		outputs: [
			"Befund",
			"Widersprüche",
			"Lücken",
			"Risiken",
			"nächste Klärung"
		],
		neverSay: [
			"vertrau mir",
			"passt schon",
			"offensichtlich",
			"ich erinnere mich genau"
		],
		intro: (e, t) => `${e} hat zwei Spuren gegengeprüft: „${t}“ ist beendet, der Befund liegt vor.`,
		interim: (e, t) => `${e} hat den Zwischenstand gegengeprüft: ${t}.`,
		interimFocus: ({ evidence: e }) => `Geprüft: ${e.length} Beleg${e.length === 1 ? "" : "e"} im Zwischenstand. Was nicht darunter steht, ist nicht belegt.`,
		focus: ({ evidence: e, acceptance: t, issues: n }) => {
			let r = e.length;
			return `${r ? `${r} Beleg${r === 1 ? "" : "e"} im Contract.` : "Kein Beleg im Contract. Damit ist der Befund nicht gedeckt."}${t ? ` Abnahme: ${t}` : " Eine Abnahme fehlt."}${n.length ? ` Offene Hinweise: ${n.length}.` : ""}`;
		}
	})
}), Ut = Object.freeze(Object.values(Ht)), Wt = Object.freeze({
	id: "generic",
	role: "agent",
	name: "Die Werkstatt",
	roleTitle: "Agent der Werkstatt",
	perspective: "Die Werkstatt",
	aliases: [],
	portraitRole: "runner",
	aspect: "Ausführung und Ergebnis",
	priority: "sauber abschließen",
	layout: "notiz",
	tone: "sachlich",
	voice: "sachlich, knapp",
	kicker: "Werkbericht",
	paperLabel: "Werkbericht",
	stamp: "Abgelegt",
	resultTitle: "Ergebnis",
	focusTitle: "Was bleibt",
	outputs: [
		"Ergebnis",
		"Belege",
		"offene Punkte"
	],
	neverSay: ["unbelegte Fertigmeldung"],
	intro: (e, t) => `${e} hat den Auftrag „${t}“ beendet.`,
	interim: (e, t) => `${e} hat den Zwischenstand gesichert: ${t}.`,
	interimFocus: () => "Der Zwischenstand ist eine Zwischenrechnung, kein Abschluss.",
	focus: ({ evidence: e, issues: t }) => `${e.length ? `${e.length} Belege im Contract.` : "Kein Beleg im Contract."}${t.length ? " Offene Hinweise bleiben stehen." : ""}`
}), Gt = Object.freeze({
	complete: "abgeschlossen",
	done: "abgeschlossen",
	blocked: "blockiert",
	failed: "fehlgeschlagen",
	error: "fehlgeschlagen",
	cancelled: "abgebrochen",
	canceled: "abgebrochen",
	invalid_contract: "Contract ungültig",
	complete_with_warnings: "abgeschlossen, mit Hinweisen"
});
function Kt(e) {
	let t = String(e || "").toLowerCase();
	if (Ht[t]) return Ht[t];
	for (let e of Ut) if (Array.isArray(e.aliases) && e.aliases.includes(t)) return e;
	return Wt;
}
function qt(e, t, n, r) {
	return t.compression ? "Zwischenstand" : e.id === "main" ? n === "failed" || n === "blocked" || n === "cancelled" ? "Nicht abgenommen" : r ? "Geliefert" : "Nicht abgenommen" : e.stamp;
}
function Jt(e = {}) {
	let t = new Set(Bt.map((e) => e.id));
	return {
		tone: (/* @__PURE__ */ new Set([
			"sachlich",
			"knapp",
			"warm",
			"sarkastisch"
		])).has(e.tone) ? e.tone : Vt.tone,
		structure: t.has(e.structure) ? e.structure : Vt.structure,
		note: String(e.note || "").replace(/\s+/g, " ").trim().slice(0, 320),
		sound: e.sound === void 0 ? Vt.sound : !!e.sound
	};
}
function Yt(e = {}) {
	let t = e.contract;
	if (!t) return {};
	if (typeof t == "object") return t;
	let n = String(t), r = n.indexOf("{"), i = n.lastIndexOf("}");
	if (r < 0 || i <= r) return {};
	try {
		let e = JSON.parse(n.slice(r, i + 1));
		return e && typeof e == "object" ? e : {};
	} catch {
		return {};
	}
}
function Xt(e = {}) {
	let t = String(e.state || e.status || "").toLowerCase();
	if (t === "blocked") return "blocked";
	if (t === "cancelled" || t === "canceled") return "cancelled";
	if (t === "failed" || t === "error" || t === "invalid_contract") return "failed";
	if (t === "complete" || t === "done" || t === "complete_with_warnings") return "complete";
	let n = Number(e.exit);
	return Number.isFinite(n) && n > 0 ? "failed" : t || "complete";
}
function Zt(e = {}) {
	let t = Xt(e);
	return Gt[t] || t || "unbekannt";
}
function Qt(e = {}) {
	let t = Xt(e);
	return t === "failed" || t === "blocked" || t === "cancelled" ? "bad" : String(e.state || e.status || "").toLowerCase() === "complete_with_warnings" ? "warn" : "ok";
}
function $t(e) {
	return String(e || "").replace(/\\n/g, "\n").replace(/(^|\n)\s*CONTRACT\s*:[\s\S]*$/i, " ").replace(/^```[a-z0-9_-]*\s*$/gim, "").replace(/```/g, "").replace(/^#{1,6}\s+/gm, "").replace(/^\s*[-*•]\s+/gm, "").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
}
function en(e, t) {
	let n = String(e || "").trim();
	if (n.length <= t) return n;
	let r = n.slice(0, t), i = Math.max(r.lastIndexOf(". "), r.lastIndexOf("! "), r.lastIndexOf("? "), r.lastIndexOf("; "), r.lastIndexOf("\n"));
	return (i >= Math.floor(t * .45) ? r.slice(0, i + 1) : r.replace(/\s+\S*$/, "")).trim() + " …";
}
function tn(e, t = 900) {
	return en($t(e).replace(/\s+/g, " "), t);
}
function nn(e, t = 2400) {
	return Object.entries(un).reduce((e, [t, n]) => e.replaceAll(t, n), $t(e)).split(/\r?\n/).map((e) => e.trim()).filter(Boolean).join("\n").slice(0, t);
}
function rn(e) {
	let t = String(e || "").trim();
	if (!t) return "";
	let n = t.replace(/^([a-zäöüß])/, (e) => e.toUpperCase());
	return /[.!?…:]$/.test(n) ? n : n + ".";
}
function an(e, t = 68) {
	let n = $t(e).replace(/\s+/g, " ").trim();
	return n ? n.length > t ? n.slice(0, t - 1).replace(/\s+\S*$/, "") + "…" : n : "Auftrag";
}
function on(e = {}) {
	let t = Yt(e), n = [
		t.summary,
		t.board?.summary,
		e.summary,
		e.resultPreview,
		e.result,
		e.error
	];
	for (let e of n) {
		let t = tn(e, 720);
		if (t && !/^\{/.test(t)) return t;
	}
	return Xt(e) === "complete" ? "Der Lauf ist beendet. Ein ausformuliertes Ergebnis liegt nicht vor." : `Der Lauf wurde mit dem Status „${Zt(e)}“ beendet. Ein Ergebnisbericht liegt nicht vor.`;
}
function sn(e = {}) {
	return e.compression ? `Zwischenbericht · ${e.compression.levelLabel || "Verdichtung"}` : an(e.task || e.title || "Auftrag ohne Titel");
}
function cn(e = {}) {
	let t = Date.parse(e.startedAt || e.createdAt || ""), n = Date.parse(e.finishedAt || "");
	if (!Number.isFinite(t) || !Number.isFinite(n) || n < t) return "nicht erfasst";
	let r = Math.round((n - t) / 1e3);
	if (r < 60) return `${r} s`;
	let i = Math.floor(r / 60), a = r % 60;
	return i < 60 ? `${i}:${String(a).padStart(2, "0")} min` : `${Math.floor(i / 60)} h ${String(i % 60).padStart(2, "0")} min`;
}
function ln(e) {
	let t = Math.max(0, Number(e) || 0);
	return t < 1024 ? `${t} B` : `${(t / 1024).toFixed(1).replace(".", ",")} kB`;
}
var un = Object.freeze({
	"evidence-sieve": "Belegsieb",
	"contract-anchor": "Vertragsanchor",
	"tail-window": "Endfenster"
}), dn = Object.freeze({
	turn_round: "Rundenwechsel",
	model_switch: "Modellwechsel",
	contract_advance: "Vertragswechsel",
	agent: "Agentenlauf",
	manual: "manuell"
});
function fn(e) {
	return un[String(e || "")] || e || "nicht erfasst";
}
function pn(e) {
	return dn[String(e || "")] || e || "nächste Runde";
}
function mn(e = {}) {
	let t = e.compression || {};
	return [
		{
			label: "Ebene",
			value: t.levelLabel || "Zwischenstand"
		},
		{
			label: "Methode",
			value: fn(t.method)
		},
		{
			label: "Vorher",
			value: ln(t.beforeBytes)
		},
		{
			label: "Nachher",
			value: ln(t.afterBytes)
		},
		{
			label: "Gespart",
			value: ln(t.savedBytes)
		},
		{
			label: "Grund",
			value: tn(pn(t.reason), 120)
		},
		{
			label: "Auftrag",
			value: an(e.task || "Zwischenstand", 90)
		}
	];
}
function hn(e = {}) {
	if (e.compression) return mn(e);
	let t = Yt(e), n = [
		{
			label: "Status",
			value: Zt(e)
		},
		{
			label: "Dauer",
			value: cn(e)
		},
		{
			label: "Modell",
			value: e.model || "nicht erfasst"
		}
	], r = Number(e.usage?.prompt_tokens || 0) + Number(e.usage?.completion_tokens || 0);
	if (r > 0 && n.push({
		label: "Tokens",
		value: `${r.toLocaleString("de-DE")} · ${Number(e.usage?.prompt_tokens || 0).toLocaleString("de-DE")} rein / ${Number(e.usage?.completion_tokens || 0).toLocaleString("de-DE")} raus`
	}), e.finishedAt) {
		let t = new Date(e.finishedAt);
		Number.isNaN(t.getTime()) || n.push({
			label: "Beendet",
			value: t.toLocaleString("de-DE", {
				dateStyle: "short",
				timeStyle: "short"
			})
		});
	}
	return t.acceptance && n.push({
		label: "Abnahme",
		value: tn(t.acceptance, 180)
	}), n;
}
function gn(e = {}) {
	if (e.compression) {
		let t = Array.isArray(e.compression.evidence) ? e.compression.evidence : [];
		return [...String(e.compression.digest || "").split(/\r?\n/).filter((e) => e.startsWith("- ")).map((e) => e.slice(2)), ...t].map((e) => tn(e, 220)).filter((e, t, n) => e && !n.slice(0, t).some((t) => t === e || t.startsWith(e) || e.startsWith(t))).slice(0, 7);
	}
	let t = Yt(e), n = [], r = (e) => {
		let t = tn(e, 220);
		t && !n.includes(t) && n.push(t);
	};
	for (let e of Array.isArray(t.evidence) ? t.evidence : []) r(e);
	for (let e of Array.isArray(t.board?.checked) ? t.board.checked : []) r("geprüft: " + e);
	for (let e of Array.isArray(t.board?.knownIssues) ? t.board.knownIssues : []) r("Hinweis: " + e);
	for (let e of Array.isArray(t.board?.openTasks) ? t.board.openTasks : []) r("offen: " + e);
	return n.slice(0, 7);
}
function _n(e = {}) {
	let t = Yt(e);
	return [...Array.isArray(t.board?.knownIssues) ? t.board.knownIssues : [], ...Array.isArray(t.board?.openTasks) ? t.board.openTasks : []].map((e) => tn(e, 160)).filter(Boolean);
}
function vn(e, t, n) {
	let { result: r, facts: i, evidence: a, note: o, interim: s } = n, c = s ? {
		id: "verlauf",
		title: "Was zusammengeführt wurde",
		body: n.digest
	} : null;
	return t.structure === "chronik" ? [
		{
			id: "auftrag",
			title: s ? "Auftrag im Lauf" : "Auftrag",
			body: n.task
		},
		c || {
			id: "verlauf",
			title: "Verlauf",
			body: null,
			facts: i
		},
		...s ? [] : [r],
		{
			id: `fokus-${e.id}`,
			title: e.focusTitle,
			body: n.focus
		},
		a,
		o
	] : t.structure === "bulletin" ? [
		{
			id: `fokus-${e.id}`,
			title: e.focusTitle,
			body: n.focus
		},
		r,
		c,
		{
			id: "eckdaten",
			title: s ? "Eckdaten der Verdichtung" : "Was zählt",
			facts: i
		},
		a,
		o
	] : [
		r,
		{
			id: `fokus-${e.id}`,
			title: e.focusTitle,
			body: n.focus
		},
		c,
		{
			id: "eckdaten",
			title: s ? "Eckdaten der Verdichtung" : "Eckdaten",
			facts: i
		},
		a,
		o
	];
}
function yn(e = {}, t = {}) {
	let n = Kt(e.role), r = Jt(t), i = {
		...r,
		tone: n.tone
	}, a = e.compression || null, o = !!a, s = an(e.task), c = on(e), l = o ? "running" : Xt(e), u = o ? "info" : Qt(e), d = Yt(e), f = gn(e), p = _n(e), m = tn(d.acceptance, 180), h = n.name || R(e.role || "agent"), g = rn(`${o ? n.interim(h, a.levelLabel || "Kompression") : n.intro(h, s)}${o ? " Das ist ein Zwischenstand, kein Abschluss; der Lauf geht weiter." : u === "bad" ? ` Der Lauf ist nicht sauber durchgekommen; der Status lautet „${Zt(e)}“.` : u === "warn" ? " Der Lauf ist abgeschlossen, aber es gibt offene Hinweise." : ""}`.replace(/\s+/g, " ").trim()), _ = rn(tn(c, 210)), v = o ? n.interimFocus({
		evidence: f,
		compression: a,
		summary: c
	}) : n.focus({
		status: l,
		acceptance: m,
		evidence: f,
		issues: p,
		summary: c
	}), y = hn(e), b = {
		id: "ergebnis",
		title: o ? "Zwischenstand" : n.resultTitle,
		body: rn(c)
	}, x = vn(n, i, {
		task: rn(s),
		result: b,
		facts: y,
		focus: rn(v),
		interim: o,
		digest: o ? nn(a.digest || c, 2400) : null,
		evidence: f.length ? {
			id: "belege",
			title: o ? "Belege im Zwischenstand" : "Belege",
			bullets: f
		} : null,
		note: r.note ? {
			id: "notiz",
			title: "Zusatz aus dem Büro",
			body: r.note
		} : null
	}).filter(Boolean);
	return {
		jobId: e.id || "",
		compressionId: a?.id || null,
		kind: o ? "compression" : "job",
		compression: a,
		role: e.role || "agent",
		name: h,
		profileId: n.id,
		profile: n,
		layout: n.layout,
		aspect: n.aspect,
		priority: n.priority,
		voice: n.voice,
		stamp: qt(n, e, l, m),
		paperLabel: o ? "Zwischenbericht" : n.paperLabel,
		accent: _e(e.role || "agent"),
		roleTitle: n.roleTitle || n.aspect,
		perspective: n.perspective || n.aspect,
		outputs: Array.isArray(n.outputs) ? n.outputs : [],
		neverSay: Array.isArray(n.neverSay) ? n.neverSay : [],
		avatarRole: n.portraitRole || e.role || "agent",
		portrait: ge(n.portraitRole || e.role || "agent"),
		kicker: n.kicker,
		title: sn(e),
		substitute: s,
		lead: g,
		quote: _,
		status: l,
		statusLabel: o ? `Zwischenstand · ${a.levelLabel || "Kompression"}` : Zt(e),
		statusTone: u,
		facts: y,
		evidence: f,
		issues: p,
		note: r.note,
		settings: i,
		sections: x,
		finishedAt: e.finishedAt || null,
		createdAt: e.createdAt || null,
		model: e.model || "",
		job: e
	};
}
function bn(e) {
	if (!e) return "";
	let t = [
		`${e.name} · ${e.roleTitle || e.aspect}`,
		e.perspective && e.perspective !== e.roleTitle ? `Blick: ${e.perspective}` : "",
		e.outputs?.length ? `Ausgabe: ${e.outputs.join(" · ")}` : ""
	].filter(Boolean), n = [
		`${e.kicker}: ${e.title}`,
		...t,
		"",
		e.lead
	];
	for (let t of e.sections || []) {
		n.push("", t.title), t.body && n.push(t.body);
		for (let e of t.bullets || []) n.push("• " + e);
		for (let e of t.facts || []) n.push(`• ${e.label}: ${e.value}`);
	}
	return e.note && n.push("", "Zusatz aus dem Büro", e.note), n.join("\n").trim();
}
function xn(e = !0) {
	if (!e) return !1;
	let t = globalThis.AudioContext || globalThis.webkitAudioContext;
	if (typeof t != "function") return !1;
	try {
		let e = new t(), n = e.currentTime, r = e.createGain();
		return r.gain.setValueAtTime(1e-4, n), r.gain.exponentialRampToValueAtTime(.11, n + .025), r.gain.exponentialRampToValueAtTime(1e-4, n + 1.05), r.connect(e.destination), [
			523.25,
			659.25,
			783.99
		].forEach((t, i) => {
			let a = e.createOscillator(), o = e.createGain(), s = n + i * .14;
			a.type = "sine", a.frequency.setValueAtTime(t, s), o.gain.setValueAtTime(1e-4, s), o.gain.exponentialRampToValueAtTime(.8, s + .02), o.gain.exponentialRampToValueAtTime(1e-4, s + .55), a.connect(o), o.connect(r), a.start(s), a.stop(s + .6);
		}), e.state === "suspended" && e.resume().catch(() => {}), globalThis.setTimeout?.(() => {
			try {
				e.close();
			} catch {}
		}, 1600), !0;
	} catch {
		return !1;
	}
}
// factory/web/ReportShelf.jsx
function Sn(e, t = 42) {
	let n = String(e || "").replace(/\s+/g, " ").trim();
	return n.length > t ? n.slice(0, t - 1).replace(/\s+\S*$/, "") + "…" : n;
}
function Cn({ store: e }) {
	let t = V(e, e.selectors.reportArchive);
	return t.length ? /* @__PURE__ */ (0, H.jsxs)("section", {
		className: "report-shelf",
		id: "report-shelf",
		"aria-label": "Werk- und Zwischenberichte im Büro",
		children: [/* @__PURE__ */ (0, H.jsxs)("div", {
			className: "report-shelf-head",
			children: [
				/* @__PURE__ */ (0, H.jsx)("span", {
					className: "report-shelf-dot",
					"aria-hidden": "true"
				}),
				/* @__PURE__ */ (0, H.jsx)("b", { children: "Berichte" }),
				/* @__PURE__ */ (0, H.jsxs)("span", { children: [t.length, " im Büro"] }),
				/* @__PURE__ */ (0, H.jsx)("span", {
					className: "report-shelf-hint",
					children: "bei jeder Verdichtung"
				})
			]
		}), /* @__PURE__ */ (0, H.jsx)("div", {
			className: "report-shelf-list",
			children: t.map((t) => {
				let n = Kt(t.role || "agent"), r = t.agentName || n.name;
				return /* @__PURE__ */ (0, H.jsxs)("button", {
					type: "button",
					className: `report-shelf-card is-${t.statusTone || "ok"}`,
					onClick: () => e.openArchivedReport(t.id),
					title: `${r} · ${t.title} · ${t.statusLabel || ""}`,
					children: [/* @__PURE__ */ (0, H.jsx)(zt, {
						role: t.portraitRole || n.portraitRole || t.role || "agent",
						size: 26
					}), /* @__PURE__ */ (0, H.jsxs)("span", {
						className: "report-shelf-copy",
						children: [/* @__PURE__ */ (0, H.jsx)("b", { children: Sn(t.title, 46) }), /* @__PURE__ */ (0, H.jsxs)("small", { children: [
							r,
							" · ",
							t.kind === "compression" ? t.levelLabel || "Zwischenbericht" : t.statusLabel || "Bericht",
							" · ",
							String(t.finishedAt || "").slice(11, 16) || "—"
						] })]
					})]
				}, t.id);
			})
		})]
	}) : null;
}
// factory/web/OrchestratorChatPanel.jsx
var wn = R("orchestrator"), Tn = [
	"Status & offene Aufgaben im Projekt zusammenfassen",
	"Codebase auf Risiken prüfen und Review delegieren",
	"Nächsten Umsetzungsschritt planen und verteilen"
];
function En(e) {
	let t = String(e || "");
	return t.length >= 16 ? t.slice(11, 16) : "jetzt";
}
function Dn({ store: e }) {
	let { jobs: t, missions: n, events: r, recentEvents: i, sessions: a, selectedSessionId: o, optimisticChat: s, progression: c, intakePreview: l } = V(e, e.selectors.orchestratorChat), { activeRailTab: u } = V(e, e.selectors.layout), [d, f] = (0, _.useState)(""), [p, m] = (0, _.useState)(""), [h, g] = (0, _.useState)(!1), [v, y] = (0, _.useState)(!1), [b, x] = (0, _.useState)(!1), [S, C] = (0, _.useState)(null), [w, T] = (0, _.useState)(!1), [E, D] = (0, _.useState)(0), [O, k] = (0, _.useState)({
		pending: [],
		grants: [],
		contracts: []
	}), A = (0, _.useRef)(null), j = (0, _.useRef)(!0), M = (0, _.useRef)(0), ee = (0, _.useRef)(""), N = b && S === null && !w, P = async () => {
		if (!o || b) k({
			pending: [],
			grants: [],
			contracts: []
		});
		else try {
			let t = "?sessionId=" + encodeURIComponent(o), [n, r] = await Promise.all([e.api("/api/permissions" + t).catch(() => ({
				pending: [],
				grants: []
			})), e.api("/api/contract-requests" + t).catch(() => ({ requests: [] }))]);
			k({
				pending: n.pending || [],
				grants: n.grants || [],
				contracts: (r.requests || []).filter((e) => e.status === "pending")
			});
		} catch {}
	};
	(0, _.useEffect)(() => {
		if (P(), !o) return;
		let e = setInterval(() => {
			P();
		}, 6e3);
		return () => clearInterval(e);
	}, [o, b]);
	let te = async (t, n, r = "once") => {
		try {
			await e.api("/api/permissions/" + encodeURIComponent(t) + "/decision", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					decision: n,
					scope: r
				})
			}), e.showToast(n === "allow" ? r === "always" ? "dauerhaft erlaubt" : "einmal erlaubt" : "abgelehnt"), await P();
		} catch (t) {
			e.showToast("Freigabe fehlgeschlagen: " + t.message);
		}
	}, ne = async (t, n) => {
		try {
			await e.api("/api/contract-requests/" + encodeURIComponent(t) + "/decision", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ decision: n })
			}), e.showToast(n === "allow" ? "Arbeitsregel angepasst" : "Anpassung abgelehnt"), await e.refreshAll(), await P();
		} catch (t) {
			e.showToast("Entscheidung fehlgeschlagen: " + t.message);
		}
	}, re = a.find((e) => e.id === o) || null, F = b ? "" : o, ie = b ? S || [] : t, ae = (0, _.useMemo)(() => F ? ie.filter((e) => e.sessionId === F) : ie, [ie, F]), oe = (0, _.useMemo)(() => new Set(ae.map((e) => e.id)), [ae]), se = (e, t) => !F || t && String(t) === F ? !0 : !!(e && oe.has(e)), ce = (0, _.useMemo)(() => ae.filter((e) => e.role === "orchestrator" && String(e.jobKind || "work") !== "skill_outjob"), [ae]), le = (0, _.useMemo)(() => ae.filter((e) => e.role !== "orchestrator" && !e.parentId && String(e.jobKind || "work") !== "skill_outjob"), [ae]), ue = (0, _.useMemo)(() => ce.slice(0, 14).reverse(), [ce]), de = (0, _.useMemo)(() => le.slice(0, 8).reverse(), [le]), fe = (0, _.useMemo)(() => Pe(ae, F, { allowAny: b }), [
		ae,
		b,
		F
	]), pe = !b && o && n?.current && n.current.sessionId === o ? n.current : null, me = (0, _.useMemo)(() => {
		if (N) return [];
		let e = /* @__PURE__ */ new Map();
		for (let t of ae) Ne.has(t.state) && String(t.jobKind || "work") !== "skill_outjob" && (e.has(t.role) || e.set(t.role, t));
		return [...e.values()].slice(0, 6);
	}, [ae, N]), I = (0, _.useMemo)(() => {
		if (b) return {
			pct: 0,
			label: fe ? "Aktiv" : "Gesamtansicht",
			goal: "Gesamtansicht über alle Sessions — nur lesend. Für Aufträge eine Session wählen."
		};
		if (!o) return {
			pct: 0,
			label: "Gesamtansicht",
			goal: "Keine Session gewählt — Fragen laufen direkt, Aufträge legen eine Session an."
		};
		if (!pe) return {
			pct: 0,
			label: "Bereit",
			goal: `Direktkanal zu ${wn} bereit — Auftrag oder Frage senden.`
		};
		let e = pe.stages || [], t = e.filter((e) => e.state === "complete").length, n = e.some((e) => e.state === "running"), r = e.length ? Math.round((t + (n ? .5 : 0)) / e.length * 100) : pe.state === "complete" ? 100 : 18, i = pe.state === "blocked" ? "Blockiert" : pe.state === "complete" ? "Fertig" : "Aktiv";
		return {
			pct: Math.max(0, Math.min(100, r)),
			label: i,
			goal: String(pe.goal || "").replace(/\s+/g, " ").trim() || "Mission aktiv"
		};
	}, [
		pe,
		b,
		fe,
		o
	]), L = (0, _.useMemo)(() => {
		let e = /* @__PURE__ */ new Map();
		for (let t of ae) {
			if (!t.parentId || String(t.jobKind || "work") === "skill_outjob") continue;
			let n = e.get(t.parentId) || [];
			n.push(t), e.set(t.parentId, n);
		}
		return e;
	}, [ae]), he = (0, _.useMemo)(() => {
		let e = /* @__PURE__ */ new Map();
		for (let t of ae) String(t.jobKind || "work") === "skill_outjob" && t.sourceJobId && (e.has(t.sourceJobId) || e.set(t.sourceJobId, t));
		return e;
	}, [ae]), ge = (0, _.useMemo)(() => {
		let e = /* @__PURE__ */ new Map();
		for (let t of c?.recentImpulses || []) se(t?.jobId, t?.sessionId) && t?.jobId && !e.has(t.jobId) && e.set(t.jobId, t);
		for (let t of [...i, ...r]) {
			if (!String(t?.type || "").startsWith("skill.") || t.type === "skill.activated" || t.type === "skill.outjob.start" || t.type === "skill.outjob.queued") continue;
			let n = t.payload && typeof t.payload == "object" ? t.payload : t;
			se(n.jobId, n.sessionId || t.sessionId) && n.jobId && n.summary && !e.has(n.jobId) && e.set(n.jobId, {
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
		r,
		F,
		oe
	]), _e = (0, _.useMemo)(() => {
		let e = /* @__PURE__ */ new Map();
		for (let t of ae) Array.isArray(t.activatedSkills) && t.activatedSkills.length && e.set(t.id, t.activatedSkills);
		for (let t of [...i, ...r]) {
			if (t?.type !== "skill.activated") continue;
			let n = t.payload && typeof t.payload == "object" ? t.payload : t;
			if (!se(n.jobId, n.sessionId || t.sessionId) || !n.jobId || !n.skillName) continue;
			let r = e.get(n.jobId) || [];
			r.some((e) => e.skillName === n.skillName) || e.set(n.jobId, [...r, n]);
		}
		return e;
	}, [
		ae,
		i,
		r,
		F,
		oe
	]), R = (0, _.useMemo)(() => {
		let e = [], t = /* @__PURE__ */ new Set();
		for (let n of ue) {
			let r = n.createdAt || "", i = String(n.task || "").trim();
			i && (t.add(i.toLowerCase()), e.push({
				id: `u-${n.id}`,
				who: "user",
				text: i,
				time: En(r),
				sortKey: r || n.id,
				jobId: n.id
			}));
			let a = L.get(n.id) || [], o = Ne.has(n.state), s = String(n.resultPreview || n.contract?.summary || n.error || (o ? "Koordiniert den Auftrag." : "Kein Ergebnisbericht.")).trim(), c = o ? null : ge.get(n.id) || null, l = he.get(n.id) || null, u = _e.get(n.id) || [];
			e.push({
				id: `k-${n.id}`,
				who: "orchestrator",
				role: "orchestrator",
				authorName: wn,
				authorRole: "Orchestrator",
				tag: Et(n).label,
				text: s,
				learningNote: c?.summary || (l?.state === "running" ? "⚒ Skill-Schmiede Outjob läuft…" : null),
				activatedSkills: u,
				state: n.state || "queued",
				exit: n.exit,
				time: En(n.finishedAt || n.createdAt),
				sortKey: (n.finishedAt || r || n.id) + "~1",
				jobId: n.id
			});
			for (let t of a.slice(0, 4)) {
				let r = mt(t.role), i = String(t.resultPreview || t.contract?.summary || t.error || (Ne.has(t.state) ? "Noch kein Zwischenbericht." : "Ohne Ergebnisbericht.")).trim(), a = t.state === "complete" && ge.get(t.id) || null, o = he.get(t.id) || null, s = _e.get(t.id) || [];
				e.push({
					id: `c-${t.id}`,
					who: "agent",
					role: t.role,
					authorName: r.name,
					authorRole: r.role,
					tag: Et(t).label,
					text: i,
					learningNote: a?.summary || (o?.state === "running" ? "⚒ Skill-Schmiede Outjob läuft…" : null),
					activatedSkills: s,
					state: t.state || "queued",
					time: En(t.finishedAt || t.createdAt),
					sortKey: (t.finishedAt || t.createdAt || n.id) + "~2",
					jobId: t.id
				});
			}
		}
		for (let t of de) {
			let n = mt(t.role), r = t.state === "complete" && ge.get(t.id) || null, i = he.get(t.id) || null, a = _e.get(t.id) || [];
			e.push({
				id: `s-${t.id}`,
				who: "agent",
				role: t.role,
				authorName: n.name,
				authorRole: n.role,
				tag: Et(t).label,
				text: String(t.resultPreview || t.contract?.summary || t.error || t.task || "Auftrag").trim(),
				learningNote: r?.summary || (i?.state === "running" ? "⚒ Skill-Schmiede Outjob läuft…" : null),
				activatedSkills: a,
				state: t.state || "queued",
				time: En(t.finishedAt || t.createdAt),
				sortKey: (t.finishedAt || t.createdAt || t.id) + "~1",
				jobId: t.id
			});
		}
		let n = [...i, ...r], a = /* @__PURE__ */ new Set();
		for (let r of n) {
			if (!r || a.has(r.id)) continue;
			a.add(r.id);
			let n = String(r.type || ""), i = r.payload && typeof r.payload == "object" ? r.payload : r;
			if ((n !== "user.message" || se(i.jobId || r.jobId || null, i.sessionId || r.sessionId)) && n === "user.message" && (i.body || i.message || i.text)) {
				let n = String(i.body || i.message || i.text).trim();
				if (!n || t.has(n.toLowerCase())) continue;
				t.add(n.toLowerCase()), e.push({
					id: `ev-u-${r.id}`,
					who: "user",
					text: n,
					time: En(r.t),
					sortKey: r.t || String(r.id),
					jobId: r.jobId || i.jobId || null
				});
			}
		}
		let o = pe?.reports || [];
		for (let t of o.slice(-6)) t?.body && e.push({
			id: `rep-${t.id || t.createdAt || t.stage}`,
			who: "orchestrator",
			role: "orchestrator",
			authorName: wn,
			authorRole: "Orchestrator",
			text: t.body,
			tag: t.stage ? `Stufe ${t.stage}` : "Bericht",
			state: "running",
			time: En(t.createdAt),
			sortKey: t.createdAt || ""
		});
		let l = /* @__PURE__ */ new Set(), u = (t) => {
			if (!t || !t.dialogue || !se(t.jobId || t.refId || null, t.sessionId)) return;
			let n = `${t.jobId || t.refId || ""}:${t.patternKey || ""}:${t.xpDelta || 0}`;
			if (l.has(n)) return;
			l.add(n);
			let r = Number(t.xpDelta || 0) < 0, i = mt(t.role || "editor"), a = r ? "orchestrator" : t.role || "orchestrator", o = mt(a);
			e.push({
				id: `xpd-${t.id || n}`,
				who: a === "orchestrator" ? "orchestrator" : "agent",
				role: a,
				authorName: r ? wn : i.name,
				authorRole: r ? `Rüge an ${i.name}` : o.role,
				tag: r ? `${t.xpDelta} XP` : `+${t.xpDelta} Bonus-XP`,
				text: t.dialogue,
				xpKind: r ? "penalty" : "bonus",
				xpTech: `${t.patternLabel || t.patternKey || "Muster"}${t.streak ? ` · Serie ×${t.streak}` : ""}`,
				time: En(t.createdAt),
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
					sessionId: e.sessionId || t.sessionId || null,
					createdAt: t.t
				});
			} else if (n === "skill.escalated" || n === "skill.forgotten") {
				let r = t.payload && typeof t.payload == "object" ? t.payload : t;
				if (!se(r.jobId || t.jobId || null, r.sessionId || t.sessionId)) continue;
				let i = mt(r.role || "editor"), a = n === "skill.forgotten";
				e.push({
					id: `ske-${t.id}`,
					who: a ? "orchestrator" : "agent",
					role: a ? "orchestrator" : r.role || "editor",
					authorName: a ? wn : i.name,
					authorRole: a ? `Skill-Prüfung · ${i.name}` : i.role,
					tag: a ? "Skill vergessen" : "Skill-Eskalation",
					text: r.summary || `${i.name}: ${r.skillName || "Skill"}`,
					xpKind: a ? "penalty" : "bonus",
					time: En(t.t),
					sortKey: (t.t || "zzzz") + "~4",
					jobId: r.jobId || t.jobId || null
				});
			}
		}
		for (let n of b ? [] : s) n?.body && (n.who === "orchestrator" ? e.push({
			id: n.id,
			who: "orchestrator",
			role: "orchestrator",
			authorName: wn,
			authorRole: "Orchestrator",
			tag: "Direkt",
			text: n.body,
			state: "complete",
			time: En(n.createdAt),
			sortKey: n.createdAt || "zzzz"
		}) : n.status === "sent" && t.has(n.body.toLowerCase()) || e.push({
			id: n.id,
			who: "user",
			text: n.body,
			time: En(n.createdAt),
			sortKey: n.createdAt || "zzzz",
			pending: n.status === "sending",
			error: n.error || null
		}));
		return e.sort((e, t) => String(e.sortKey).localeCompare(String(t.sortKey)));
	}, [
		ue,
		de,
		L,
		he,
		_e,
		i,
		r,
		pe,
		s,
		ge,
		c,
		F,
		oe,
		b
	]), z = b && !!o, B = ze(d, p), ve = l?.text === B ? l.lane : void 0, ye = Le({
		lane: ve,
		live: !!fe
	}), be = Re(ve, wn), xe = () => {
		let e = A.current;
		e && (e.scrollTop = e.scrollHeight, j.current = !0, D(0));
	}, Se = () => {
		let e = He(A.current);
		j.current = e, e && D(0);
	};
	(0, _.useEffect)(() => {
		let e = A.current;
		if (!e) return;
		let t = `${o}|${b}`, n = M.current, r = ee.current !== t;
		if (ee.current = t, M.current = R.length, r) {
			j.current = !0, D(0), e.scrollTop = e.scrollHeight;
			return;
		}
		if (R.length <= n) return;
		let i = R.length - n;
		j.current ? e.scrollTop = e.scrollHeight : D((e) => Ue(e, i));
	}, [
		R.length,
		o,
		b
	]), (0, _.useEffect)(() => {
		x(!1), D(0);
	}, [o]), (0, _.useEffect)(() => {
		b || e.previewIntake?.(B);
	}, [
		B,
		b,
		e
	]), (0, _.useEffect)(() => {
		if (!b) {
			C(null), T(!1);
			return;
		}
		let t = !0, n = () => {
			e.api("/api/status").then((e) => {
				t && (C(Array.isArray(e?.jobs) ? e.jobs : []), T(!1));
			}).catch(() => {
				t && T(!0);
			});
		};
		n();
		let r = setInterval(n, 5e3);
		return () => {
			t = !1, clearInterval(r);
		};
	}, [b, e]), (0, _.useEffect)(() => {
		u === "chat" && xe();
	}, [u]);
	let Ce = async (t) => {
		let n = String(t || "").trim();
		if (!n || v || z) return;
		let r = ze(n, p);
		y(!0), f(""), m(""), g(!1);
		try {
			await e.sendOrchestratorChat(r);
		} finally {
			y(!1);
		}
	};
	return /* @__PURE__ */ (0, H.jsxs)("section", {
		className: "panel orch-chat",
		id: "p-orch-chat",
		"aria-label": "Direkt-Chat mit dem Orchestrator",
		children: [
			/* @__PURE__ */ (0, H.jsxs)("div", {
				className: "orch-mission-pin",
				children: [
					/* @__PURE__ */ (0, H.jsxs)("div", {
						className: "orch-pin-top",
						children: [
							/* @__PURE__ */ (0, H.jsx)("span", {
								className: "orch-pin-star",
								"aria-hidden": "true",
								children: "★"
							}),
							/* @__PURE__ */ (0, H.jsx)("h2", {
								className: "orch-pin-title",
								children: pe ? `Mission: ${xt(pe.scope || pe.goal, 80)}` : `Orchestrator · ${wn}`
							}),
							/* @__PURE__ */ (0, H.jsx)("span", {
								className: "orch-pin-badge" + (pe?.state === "blocked" ? " is-bad" : fe ? " is-live" : ""),
								id: "orch-chat-status",
								children: fe ? `Aktiv · ${b || !re ? "alle Sessions" : xt(re.name, 14)}` : I.label
							}),
							fe && !z ? /* @__PURE__ */ (0, H.jsx)("button", {
								className: "ghost orch-stop-btn",
								type: "button",
								onClick: async () => {
									if (fe && !z && globalThis.confirm?.("Laufenden Orchestrator abbrechen?")) try {
										await e.cancelMissionJob(fe.id);
									} catch (t) {
										e.showToast("Fehler: " + t.message);
									}
								},
								children: "Stopp"
							}) : null
						]
					}),
					/* @__PURE__ */ (0, H.jsxs)("div", {
						className: "orch-pin-goal",
						title: I.goal,
						children: ["Ziel: ", xt(I.goal, 170)]
					}),
					/* @__PURE__ */ (0, H.jsxs)("div", {
						className: "orch-scope-line",
						children: [
							/* @__PURE__ */ (0, H.jsx)("span", {
								className: "orch-scope-kicker",
								children: "Bereich"
							}),
							o ? /* @__PURE__ */ (0, H.jsx)("button", {
								type: "button",
								className: "orch-scope-btn" + (b ? " is-all" : ""),
								onClick: () => x((e) => !e),
								title: b ? "Zurück auf die gewählte Session" : "Alle Sessions anzeigen — lesend, ohne Aufträge zu starten",
								children: b ? "Gesamtansicht · alle Sessions" : `Session · ${xt(re?.name || "gewählt", 30)}`
							}) : /* @__PURE__ */ (0, H.jsxs)(H.Fragment, { children: [/* @__PURE__ */ (0, H.jsx)("span", {
								className: "orch-scope-static",
								children: "Gesamtansicht · keine Session"
							}), /* @__PURE__ */ (0, H.jsx)("button", {
								type: "button",
								className: "ghost orch-scope-btn",
								onClick: () => {
									e.setRailTab("monitor"), e.setMonitorTab("sessions");
								},
								children: "Session wählen"
							})] }),
							z ? /* @__PURE__ */ (0, H.jsx)("span", {
								className: "orch-scope-warn",
								children: "nur lesend"
							}) : null,
							b && w ? /* @__PURE__ */ (0, H.jsx)("span", {
								className: "orch-scope-warn",
								children: "Status nicht lesbar — unvollständig"
							}) : null
						]
					}),
					/* @__PURE__ */ (0, H.jsx)("div", {
						className: "orch-presence",
						"aria-label": "Anwesende Agenten",
						children: me.length ? me.map((e) => {
							let t = mt(e.role);
							return /* @__PURE__ */ (0, H.jsxs)("span", {
								className: "orch-presence-chip",
								title: `${t.name} · ${e.task || e.role}`,
								children: [
									/* @__PURE__ */ (0, H.jsx)(zt, {
										role: e.role,
										size: 20
									}),
									/* @__PURE__ */ (0, H.jsx)("b", { children: t.name }),
									/* @__PURE__ */ (0, H.jsx)("em", { children: Et(e).label })
								]
							}, e.id);
						}) : /* @__PURE__ */ (0, H.jsx)("span", {
							className: "orch-presence-empty",
							children: N ? "Status wird geladen …" : b ? "Keine laufenden Läufe in der Gesamtansicht" : `Büro still · ${wn} wartet auf den nächsten Auftrag`
						})
					}),
					/* @__PURE__ */ (0, H.jsx)("div", {
						className: "orch-pin-track",
						"aria-label": `Fortschritt ${I.pct}%`,
						children: /* @__PURE__ */ (0, H.jsx)("i", { style: { width: `${Math.max(pe ? 10 : 0, I.pct)}%` } })
					})
				]
			}),
			/* @__PURE__ */ (0, H.jsx)(Cn, { store: e }),
			/* @__PURE__ */ (0, H.jsxs)("div", {
				className: "orch-feed",
				ref: A,
				id: "orch-feed",
				onScroll: Se,
				children: [
					N ? /* @__PURE__ */ (0, H.jsx)("div", {
						className: "orch-welcome",
						role: "status",
						children: /* @__PURE__ */ (0, H.jsx)("p", {
							className: "orch-welcome-lead",
							children: "Gesamtansicht wird geladen …"
						})
					}) : !R.length && b ? /* @__PURE__ */ (0, H.jsx)("div", {
						className: "orch-welcome",
						children: /* @__PURE__ */ (0, H.jsxs)("p", {
							className: "orch-welcome-lead",
							children: [
								"Keine geladenen Läufe in der Gesamtansicht. Wähle eine Session, um direkt mit ",
								wn,
								" zu sprechen."
							]
						})
					}) : R.length ? R.map((t) => /* @__PURE__ */ (0, H.jsxs)("div", {
						className: `orch-row is-${t.who}${t.xpKind ? ` is-xp-dialogue is-${t.xpKind}` : ""}`,
						children: [/* @__PURE__ */ (0, H.jsx)("div", {
							className: "orch-row-avatar",
							children: t.who === "user" ? /* @__PURE__ */ (0, H.jsx)("span", {
								className: "orch-user-av",
								"aria-hidden": "true",
								children: "Du"
							}) : /* @__PURE__ */ (0, H.jsx)(zt, {
								role: t.role || "orchestrator",
								size: 34
							})
						}), /* @__PURE__ */ (0, H.jsxs)("div", {
							className: "orch-row-main",
							children: [/* @__PURE__ */ (0, H.jsxs)("div", {
								className: "orch-msg-head",
								children: [
									/* @__PURE__ */ (0, H.jsx)("span", {
										className: "orch-msg-author",
										children: t.who === "user" ? "Du" : t.authorName
									}),
									t.authorRole ? /* @__PURE__ */ (0, H.jsxs)("span", {
										className: "orch-msg-subrole",
										children: ["· ", t.authorRole]
									}) : null,
									t.tag ? /* @__PURE__ */ (0, H.jsx)("span", {
										className: "orch-msg-tag",
										children: t.tag
									}) : null,
									/* @__PURE__ */ (0, H.jsx)("span", {
										className: "orch-msg-time",
										children: t.time
									})
								]
							}), /* @__PURE__ */ (0, H.jsxs)("div", {
								className: `orch-bubble is-${t.who}${t.xpKind ? ` is-xp-${t.xpKind}` : ""}`,
								children: [
									/* @__PURE__ */ (0, H.jsx)("div", {
										className: "orch-msg-body",
										children: t.text
									}),
									t.xpTech ? /* @__PURE__ */ (0, H.jsx)("div", {
										className: "orch-xp-callout",
										children: /* @__PURE__ */ (0, H.jsx)("span", {
											className: "orch-xp-tech",
											children: t.xpTech
										})
									}) : null,
									Array.isArray(t.activatedSkills) && t.activatedSkills.length ? /* @__PURE__ */ (0, H.jsxs)("div", {
										className: "orch-skill-activated",
										style: { "--fx-c1": t.activatedSkills[0]?.animationSpec?.primaryColor || "#38bdf8" },
										children: ["⚡ Fähigkeit aktiviert: ", t.activatedSkills.map((e) => `${e.skillName} (Lv.${e.level || 1})`).join(" · ")]
									}) : null,
									t.learningNote ? /* @__PURE__ */ (0, H.jsxs)("div", {
										className: "orch-skill-outcome",
										children: ["✦ ", t.learningNote]
									}) : null,
									t.error ? /* @__PURE__ */ (0, H.jsx)("div", {
										className: "orch-msg-err",
										children: t.error
									}) : null,
									t.jobId && t.who !== "user" ? /* @__PURE__ */ (0, H.jsxs)("button", {
										type: "button",
										className: "orch-dossier-link",
										onClick: () => e.openJobDossier(t.jobId, "orch-chat-input").catch(() => {}),
										children: ["Akte öffnen · ", t.jobId.slice(-6)]
									}) : null
								]
							})]
						})]
					}, t.id)) : /* @__PURE__ */ (0, H.jsxs)("div", {
						className: "orch-welcome",
						children: [/* @__PURE__ */ (0, H.jsxs)("p", {
							className: "orch-welcome-lead",
							children: [
								"Direktkanal zu ",
								/* @__PURE__ */ (0, H.jsx)("strong", { children: wn }),
								". Eine Frage wird direkt beantwortet, ein kleiner Auftrag geht als einzelner Job raus, und nur echter Strukturbedarf startet eine Mission. ",
								wn,
								" sagt dir, was er daraus macht."
							]
						}), /* @__PURE__ */ (0, H.jsx)("div", {
							className: "orch-starters",
							children: Tn.map((e) => /* @__PURE__ */ (0, H.jsx)("button", {
								type: "button",
								className: "ghost orch-starter",
								onClick: () => f(e),
								children: e
							}, e))
						})]
					}),
					fe ? /* @__PURE__ */ (0, H.jsxs)("div", {
						className: "orch-typing",
						"aria-live": "polite",
						children: [/* @__PURE__ */ (0, H.jsx)("span", { className: "orch-typing-dot" }), /* @__PURE__ */ (0, H.jsx)("span", { children: z ? "Laufende Läufe — die Gesamtansicht ist lesend" : `${wn} arbeitet aktiv — Antworten erscheinen live` })]
					}) : null,
					R.length > 0 && (ce.length > ue.length || le.length > de.length) ? /* @__PURE__ */ (0, H.jsxs)("div", {
						className: "orch-feed-note",
						children: [
							"Ausschnitt: ",
							ue.length,
							" von ",
							ce.length,
							" Orchestrator-Läufen",
							le.length ? ` · ${de.length} von ${le.length} Einzeljobs` : "",
							" ",
							"· ältere sind hier nicht geladen"
						]
					}) : null
				]
			}),
			E > 0 ? /* @__PURE__ */ (0, H.jsxs)("button", {
				type: "button",
				className: "orch-new-messages",
				onClick: xe,
				children: [
					"↓ ",
					E,
					" neue ",
					E === 1 ? "Nachricht" : "Nachrichten",
					/* @__PURE__ */ (0, H.jsx)("span", { children: "ans Ende springen" })
				]
			}) : null,
			/* @__PURE__ */ (0, H.jsxs)("form", {
				className: "orch-compose",
				id: "orch-chat-form",
				onSubmit: async (e) => {
					e.preventDefault(), z || await Ce(d);
				},
				children: [
					!b && (O.pending.length || O.contracts.length) ? /* @__PURE__ */ (0, H.jsxs)("div", {
						className: "orch-approvals",
						children: [O.pending.map((e) => /* @__PURE__ */ (0, H.jsxs)("div", {
							className: "orch-approval",
							children: [
								/* @__PURE__ */ (0, H.jsxs)("div", {
									className: "orch-approval-head",
									children: [/* @__PURE__ */ (0, H.jsx)("b", { children: "Zugriff nötig" }), /* @__PURE__ */ (0, H.jsxs)("span", { children: [
										e.workspace || "/project",
										" · ",
										e.commandKey
									] })]
								}),
								/* @__PURE__ */ (0, H.jsx)("p", { children: e.reason || "Ich brauche diesen Befehl, um den nächsten Schritt auszuführen." }),
								/* @__PURE__ */ (0, H.jsxs)("details", { children: [/* @__PURE__ */ (0, H.jsx)("summary", { children: "Befehl anzeigen" }), /* @__PURE__ */ (0, H.jsx)("code", { children: e.command })] }),
								/* @__PURE__ */ (0, H.jsxs)("div", {
									className: "orch-approval-actions",
									children: [
										/* @__PURE__ */ (0, H.jsx)("button", {
											type: "button",
											className: "primary",
											onClick: () => te(e.id, "allow", "once"),
											children: "Einmal erlauben"
										}),
										/* @__PURE__ */ (0, H.jsxs)("button", {
											type: "button",
											onClick: () => te(e.id, "allow", "always"),
											children: ["Dauerhaft für ", e.commandKey]
										}),
										/* @__PURE__ */ (0, H.jsx)("button", {
											type: "button",
											className: "danger",
											onClick: () => te(e.id, "deny"),
											children: "Ablehnen"
										})
									]
								})
							]
						}, e.id)), O.contracts.map((e) => /* @__PURE__ */ (0, H.jsxs)("div", {
							className: "orch-approval is-contract",
							children: [
								/* @__PURE__ */ (0, H.jsxs)("div", {
									className: "orch-approval-head",
									children: [/* @__PURE__ */ (0, H.jsx)("b", { children: "Arbeitsregel anpassen?" }), /* @__PURE__ */ (0, H.jsx)("span", { children: e.impact?.workShape || "Mission" })]
								}),
								/* @__PURE__ */ (0, H.jsx)("p", { children: e.reason }),
								/* @__PURE__ */ (0, H.jsxs)("div", {
									className: "orch-approval-actions",
									children: [/* @__PURE__ */ (0, H.jsx)("button", {
										type: "button",
										className: "primary",
										onClick: () => ne(e.id, "allow"),
										children: "Anpassung erlauben"
									}), /* @__PURE__ */ (0, H.jsx)("button", {
										type: "button",
										className: "danger",
										onClick: () => ne(e.id, "deny"),
										children: "Ablehnen"
									})]
								})
							]
						}, e.id))]
					}) : null,
					h && !z ? /* @__PURE__ */ (0, H.jsx)("input", {
						type: "text",
						className: "orch-context-input",
						placeholder: "Optionaler Kontext / Datei-Hinweis …",
						value: p,
						onChange: (e) => m(e.target.value)
					}) : null,
					/* @__PURE__ */ (0, H.jsx)("textarea", {
						id: "orch-chat-input",
						rows: 2,
						maxLength: 4e3,
						placeholder: z ? "Gesamtansicht ist lesend — Session wählen …" : fe ? `Direkt an ${wn} senden (Scope anpassen, nachfragen) …` : o ? "Auftrag, Frage oder Mission …" : "Frage oder Auftrag ohne Session …",
						value: d,
						onChange: (e) => f(e.target.value),
						onKeyDown: (e) => {
							e.key === "Enter" && !e.shiftKey && (e.preventDefault(), Ce(d));
						},
						disabled: z || re?.state !== void 0 && re.state !== "active"
					}),
					/* @__PURE__ */ (0, H.jsxs)("div", {
						className: "orch-compose-bar",
						children: [
							z ? null : /* @__PURE__ */ (0, H.jsxs)("button", {
								type: "button",
								className: "orch-ctx-btn" + (h ? " on" : ""),
								onClick: () => g((e) => !e),
								children: ["Kontext ", h ? "▴" : "▾"]
							}),
							/* @__PURE__ */ (0, H.jsx)("span", {
								className: "orch-compose-hint",
								children: z ? "Gesamtansicht ist lesend — wähle eine Session" : fe ? "Sendet direkt in die laufende Mission" : be ? `Erwartet: ${be} · Enter sendet` : "Enter sendet · Shift+Enter Umbruch"
							}),
							/* @__PURE__ */ (0, H.jsxs)("button", {
								className: "primary orch-send-btn",
								type: "submit",
								id: "orch-chat-send",
								disabled: v || !d.trim() || z,
								"aria-label": ye,
								title: ye,
								children: [/* @__PURE__ */ (0, H.jsx)("svg", {
									width: "16",
									height: "16",
									viewBox: "0 0 18 18",
									fill: "none",
									"aria-hidden": "true",
									children: /* @__PURE__ */ (0, H.jsx)("path", {
										d: "M15.8 2.2 7.6 10.4M15.8 2.2l-4.6 13.6-3.6-5.4L2.2 6.8l13.6-4.6Z",
										stroke: "currentColor",
										strokeWidth: "1.7",
										strokeLinecap: "round",
										strokeLinejoin: "round"
									})
								}), /* @__PURE__ */ (0, H.jsx)("span", { children: ye })]
							})
						]
					})
				]
			})
		]
	});
}
// factory/shared/domain.mjs
function On(e) {
	return e?.status || e?.state || "queued";
}
function kn(e) {
	let t = String(e || "");
	return t.startsWith("tool.") ? "tool" : t.startsWith("routing.") ? "routing" : t.startsWith("board.") ? "board" : t.startsWith("orchestrator.") ? "adjust" : t.startsWith("skill.") ? "skill" : t.startsWith("progression.") ? "progression" : t.startsWith("job.") || t.startsWith("llm.") ? "job" : "system";
}
function An(e) {
	return On(e);
}
function jn(e) {
	let t = String(e ?? ""), n = 0x811c9dc5;
	for (let e = 0; e < t.length; e += 1) n ^= t.charCodeAt(e), n = Math.imul(n, 16777619);
	return n >>> 0;
}
function Mn(e, t) {
	return !Array.isArray(e) || e.length === 0 ? "" : e[jn(t) % e.length];
}
var Nn = Object.freeze({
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
function Pn(e) {
	let t = String(e || "").toLowerCase();
	return Nn[t] || {
		title: t || "Gefährte",
		toolNoun: "Werkbank",
		roomVerb: "bearbeitet"
	};
}
function Fn(e = {}) {
	let t = e.payload && typeof e.payload == "object" ? e.payload : e, n = e.refs && typeof e.refs == "object" ? e.refs : e, r = String(e.type || ""), i = `${e.id ?? ""}|${e.t ?? ""}|${r}`, a = n.role || t.role || t.author || "", o = a ? Pn(a).title : "", s = n.jobId || e.jobId || n.threadId || e.threadId || "", c = s ? `${s}  ` : "";
	if (r === "skill.activated") return c + `⚡ Fähigkeit aktiviert: ${t.skillName || "Skill"}${t.matchReason ? ` (${t.matchReason})` : ""}`;
	if (r.startsWith("skill.outjob.")) {
		if (t.summary) return c + t.summary;
		let e = t.skillName || t.sourceJobId || a;
		return c + Mn([
			`⚒ Skill-Schmiede Outjob für ${e}`,
			`⚒ Talentschmiede prüft Praxisfunde (${e})`,
			`⚒ Outjob feilt an der Fähigkeit (${e})`
		], i);
	}
	if (r.startsWith("skill.")) return t.summary ? c + t.summary : c + Mn([`${a || "Agent"} veredelt ‚${t.skillName || "Talent"}‘${t.level ? ` · Lv.${t.level}` : ""}`, `Talentbewegung bei ${a || "Gilde"}: ‚${t.skillName || "Talent"}‘`], i);
	if (r.startsWith("progression.")) return t.dialogue || t.summary ? c + (t.dialogue || t.summary) : c + Mn([`Erfahrungs-Update für ${t.agentName || a || "Gefährte"} (${t.xpDelta > 0 ? "+" : ""}${t.xpDelta || 0} XP)`, `Fortschritts-Eintrag: ${t.agentName || a || "Gefährte"}`], i);
	if (r.startsWith("routing.")) {
		let e = [
			t.von && t.nach ? `${t.von} → ${t.nach}` : t.provider || "Pfad",
			t.modell,
			t.grund || t.hinweis,
			t.status
		].filter(Boolean).join(" · ");
		return c + Mn([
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
		return c + Mn([
			`Missions-Takt: ${n || r}`,
			`Etappe gemeldet: ${n || r}`,
			`Fortschritt im Auftrag: ${n || r}`
		], i);
	}
	if (r === "llm.request") {
		let e = t.modell || t.model || "";
		return c + Mn([
			`${o || "Gefährte"} befragt Modell${e ? ` (${e})` : ""}`,
			`Denkanstoß an ${e || "Modell"} durch ${a || "Agent"}`,
			`Modellanfrage läuft${e ? ` · ${e}` : ""}`
		], i);
	}
	if (r === "llm.response" || r === "llm.done") return c + Mn([`Antwort eingetroffen für ${a || "Agent"}`, `Modell liefert Resultat an ${o || a || "Werkbank"}`], i);
	if (r.startsWith("tool.")) {
		let e = t.werkzeug || t.tool || t.art || "Werkzeug";
		return c + Mn([
			`${a || "Agent"} greift zu ${e}`,
			`Werkzeug-Einsatz: ${e}${a ? ` (${a})` : ""}`,
			`Klingenschlag mit ${e}`
		], i);
	}
	if (r === "job.queued" || r === "job.added") return c + Mn([
		`Neuer Auftrag für ${a || "Gilde"} eingereiht`,
		`Arbeitsauftrag an ${o || a || "Werkbank"} übergeben`,
		`Aufnahme in die Schmiede (${a || "offen"})`
	], i);
	if (r === "job.end" || r === "job.finished") {
		let e = t.exit;
		return e === 0 ? c + Mn([
			`${o || a || "Gefährte"} meldet sauberen Abschluss (Exit 0)`,
			`Werkstück fertiggestellt durch ${a || "Agent"} (Exit 0)`,
			`Auftrag rund abgeschlossen (${a || "Agent"} · Exit 0)`
		], i) : c + Mn([`${o || a || "Agent"} bricht mit Exit ${e ?? "?"} ab`, `Lauf beendet: ${t.status || "Fehler"} (Exit ${e ?? "?"})`], i);
	}
	if (r.startsWith("board.")) {
		let e = t.author || t.role || n.role || "Team";
		if (r === "board.post") return c + Mn([`${e} eröffnet eine Frage im Forum`, `Neuer Forums-Faden von ${e}`], i);
		if (r === "board.seen" || r === "board.fetch") return c + Mn([`${e} liest den Forums-Ping`, `${e} holt Rückfrage ab`], i);
		if (r === "board.answered" || r === "board.comment") return c + Mn([`${e} antwortet im Forum`, `Rückmeldung von ${e} eingegangen`], i);
	}
	return r === "daemon.recover" || r === "daemon.start" || r === "http.listen" ? c + Mn([
		"Schmiede-Daemon synchronisiert und einsatzbereit",
		"Leitstand lauscht am Takt — Werkbänke bereit",
		"Daemon-Wache hochgefahren"
	], i) : r === "capabilities.sync" ? c + Mn(["Fähigkeits- & Modellregister abgeglichen", "Werkzeug- und Rollenprofil synchronisiert"], i) : r === "job.start" || r === "job.claim" ? c + Mn([`${o || a || "Gefährte"} nimmt Arbeit am ${Pn(a).toolNoun} auf`, `Lauf gestartet für ${a || "Agent"}`], i) : c + (t.werkzeug || t.art || t.status || n.role || t.role || t.author || t.hinweis || "");
}
function In({ activeJob: e = null, latestEvent: t = null, recentCompleted: n = null, actorName: r = "", phaseLabel: i = "", taskShort: a = "", nowMs: o = 0 } = {}) {
	let s = Math.floor((o || 0) / 45e3);
	if (e) {
		let t = e.role || "", n = Pn(t), o = r || t, s = a || e.state, c = i || Mn([
			"Im Takt",
			"Am Werk",
			"Wacht"
		], `${e.id}|tag`);
		return {
			tagText: c,
			summary: Mn([
				`${o} ${n.roomVerb}: ${s}`,
				`${o} am ${n.toolNoun} — ${s}`,
				`${c}: ${o} · ${s}`
			], `${e.id}|${e.state}|${s}`)
		};
	}
	if (t) {
		let e = String(t.type || ""), n = Fn(t).replace(/^[a-z0-9_-]+\s{2}/i, "").trim(), i = String(r || "").trim(), a = i && n.toLowerCase().startsWith(i.toLowerCase()), o = n ? i && !a && n.toLowerCase() !== i.toLowerCase() ? `${i} · ${n}` : n : `${i ? `${i} · ` : ""}${e}`;
		return {
			tagText: e.startsWith("llm.") ? "Stimme" : e.startsWith("tool.") ? t.werkzeug || t.payload?.werkzeug || "Klinge" : e.startsWith("routing.") ? "Pfad" : e.startsWith("skill.") ? "Talent" : e.startsWith("progression.") ? "Erfahrung" : "Impuls",
			summary: o
		};
	}
	if (n) {
		let e = r || n.role || "Gilde";
		return {
			tagText: n.exit === 0 ? "Vollendet" : "Geprüft",
			summary: Mn([`${e} legte ab: ${a || "Auftrag"}`, `Zuletzt am Amboss (${e}): ${a || "Auftrag"}`], `${n.id}|done`)
		};
	}
	return {
		tagText: Mn([
			"Wacht",
			"Ruht",
			"Bereit"
		], `idle-tag|${s}`),
		summary: Mn([
			"Gilde bereit — Wache am Feuer",
			"Werkbänke geordnet — wartet auf den nächsten Funken",
			"Ruhige Halle — die Schmiede hält den Takt bereit",
			"Alle Plätze aufmerksam — bereit für neue Aufträge"
		], `idle-sum|${s}`)
	};
}
// factory/web/VirtualList.jsx
var Ln = typeof window < "u" ? _.useLayoutEffect : _.useEffect, Rn = 10;
function zn({ items: e = [], itemHeight: t = 44, threshold: n = 40, overscan: r = 4, id: i, className: a = "", ariaLive: o, role: s, empty: c = null, header: l = null, renderItem: u, getKey: d, preserveScrollOnPrepend: f = !1, resetKey: p = "", scrollToTopSeq: m = 0, onScrollLockChange: h, onPrependedWhileLocked: g }) {
	let v = (0, _.useRef)(null), y = (0, _.useRef)(0), b = (0, _.useRef)(!1), x = (0, _.useRef)(null), S = (0, _.useRef)(p), C = (0, _.useRef)(m), [w, T] = (0, _.useState)(0), [E, D] = (0, _.useState)(320), O = (e, t) => d ? d(e, t) : e?.id ?? t;
	(0, _.useEffect)(() => {
		let e = v.current;
		if (!e) return;
		let t = () => {
			let t = Number(e.clientHeight || 0);
			t > 0 && D(t);
		};
		if (t(), typeof ResizeObserver == "function") {
			let n = new ResizeObserver(t);
			return n.observe(e), () => n.disconnect();
		}
	}, []), Ln(() => {
		let n = v.current;
		if (!n) return;
		if (S.current !== p || C.current !== m) {
			S.current = p, C.current = m, n.scrollTop = 0, y.current = 0, T(0), b.current && (b.current = !1, h?.(!1)), x.current = e.length ? O(e[0], 0) : null;
			return;
		}
		let r = e.length ? O(e[0], 0) : null;
		if (f && b.current && x.current !== null && r !== null && r !== x.current) {
			let r = e.findIndex((e, t) => O(e, t) === x.current);
			if (r > 0) {
				let e = r * t, i = (y.current || n.scrollTop || 0) + e;
				n.scrollTop = i, y.current = i, T(i), g?.(r);
			}
		}
		x.current = r;
	}, [
		e,
		t,
		f,
		p,
		m
	]);
	let k = Fe({
		itemCount: e.length,
		itemHeight: t,
		scrollTop: w,
		viewportHeight: E,
		overscan: r,
		threshold: n
	}), A = e.slice(k.startIndex, k.endIndex);
	return /* @__PURE__ */ (0, H.jsxs)("div", {
		ref: v,
		id: i,
		className: a,
		"aria-live": o,
		role: s,
		"data-virtualized": k.virtualized ? "1" : "0",
		"data-total-items": e.length,
		onScroll: (t) => {
			let r = t.currentTarget.scrollTop || 0;
			if (y.current = r, (e.length > n || w !== 0) && T(r), f) {
				let e = r > Rn;
				e !== b.current && (b.current = e, h?.(e));
			}
		},
		children: [l, e.length === 0 ? c : /* @__PURE__ */ (0, H.jsxs)(H.Fragment, { children: [
			k.topPx > 0 ? /* @__PURE__ */ (0, H.jsx)("div", {
				className: "virt-spacer",
				style: { height: `${k.topPx}px` },
				"aria-hidden": "true"
			}) : null,
			A.map((e, t) => {
				let n = k.startIndex + t, r = d ? d(e, n) : n;
				return /* @__PURE__ */ (0, H.jsx)(_.Fragment, { children: u(e, n) }, r);
			}),
			k.bottomPx > 0 ? /* @__PURE__ */ (0, H.jsx)("div", {
				className: "virt-spacer",
				style: { height: `${k.bottomPx}px` },
				"aria-hidden": "true"
			}) : null
		] })]
	});
}
// factory/web/SessionsPanel.jsx
function Bn({ store: e }) {
	let { sessions: t, jobs: n, selectedSessionId: r } = V(e, e.selectors.sessions), [i, a] = (0, _.useState)(""), o = t.filter((e) => e.state === "active").length, s = t.filter((e) => e.state !== "active").length, c = (e) => n.filter((t) => t.sessionId === e).slice(0, 4);
	return /* @__PURE__ */ (0, H.jsxs)("section", {
		className: "panel chats",
		id: "p-chats",
		children: [
			/* @__PURE__ */ (0, H.jsxs)("div", {
				className: "phead",
				children: [/* @__PURE__ */ (0, H.jsx)("h2", { children: "Sessions" }), /* @__PURE__ */ (0, H.jsxs)("span", {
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
			/* @__PURE__ */ (0, H.jsx)(zn, {
				id: "chats",
				className: "chatlist",
				items: t,
				itemHeight: 84,
				threshold: 35,
				getKey: (e) => e.id,
				empty: /* @__PURE__ */ (0, H.jsx)("div", {
					className: "chat-empty",
					children: "Noch keine Session. Unten eine anlegen oder einfach einen Auftrag senden — die Session entsteht automatisch."
				}),
				renderItem: (t) => {
					let n = c(t.id), i = Math.max(0, Number(t.jobs || 0) - n.length);
					return /* @__PURE__ */ (0, H.jsxs)("div", {
						className: "chat" + (t.id === r ? " on" : ""),
						"data-session": t.id,
						role: "button",
						tabIndex: 0,
						onClick: () => e.selectSession(t.id),
						onKeyDown: (n) => {
							(n.key === "Enter" || n.key === " ") && (n.preventDefault(), e.selectSession(t.id));
						},
						children: [
							/* @__PURE__ */ (0, H.jsxs)("div", {
								className: "chat-top",
								children: [/* @__PURE__ */ (0, H.jsx)("span", {
									className: "chat-name",
									children: t.name
								}), /* @__PURE__ */ (0, H.jsx)("span", {
									className: "chat-meta",
									children: t.state === "active" ? "aktiv" : Oe(t, { compact: !0 })
								})]
							}),
							/* @__PURE__ */ (0, H.jsxs)("div", {
								className: "chat-meta",
								children: [
									t.project || "ohne Projekt",
									" · ",
									Number(t.jobs || 0),
									" Turns · ",
									Ee(t.updatedAt)
								]
							}),
							n.length ? /* @__PURE__ */ (0, H.jsx)("div", {
								className: "chat-turns",
								children: n.map((t) => /* @__PURE__ */ (0, H.jsxs)("div", {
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
										/* @__PURE__ */ (0, H.jsx)("span", {
											className: "role",
											children: t.role
										}),
										/* @__PURE__ */ (0, H.jsx)("span", {
											className: "task",
											children: String(t.task || "").replace(/\s+/g, " ").slice(0, 64) || "—"
										}),
										/* @__PURE__ */ (0, H.jsxs)("span", {
											className: "state",
											children: [An(t), t.exit === null || t.exit === void 0 ? "" : ` ${t.exit}`]
										})
									]
								}, t.id))
							}) : null,
							i > 0 ? /* @__PURE__ */ (0, H.jsxs)("div", {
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
			/* @__PURE__ */ (0, H.jsxs)("form", {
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
				children: [/* @__PURE__ */ (0, H.jsx)("input", {
					id: "chat-name",
					placeholder: "neue Session — Name",
					maxLength: 80,
					autoComplete: "off",
					required: !0,
					value: i,
					onChange: (e) => a(e.target.value)
				}), /* @__PURE__ */ (0, H.jsx)("button", {
					className: "primary",
					type: "submit",
					children: "anlegen"
				})]
			})
		]
	});
}
// factory/web/MissionPanel.jsx
var Vn = [
	"queued",
	"running",
	"waiting"
], Hn = /* @__PURE__ */ new Set([
	"complete",
	"blocked",
	"failed",
	"invalid_contract",
	"running",
	"waiting"
]);
function Un(e) {
	let t = Number(e);
	if (!Number.isFinite(t) || t <= 0) return "—";
	if (t < 1e3) return t + " ms";
	let n = Math.round(t / 1e3);
	if (n < 60) return n + " s";
	let r = Math.floor(n / 60);
	return r < 60 ? r + " m " + n % 60 + " s" : Math.floor(r / 60) + " h " + r % 60 + " m";
}
function Wn(e, t = 420) {
	let n = String(e || "").replace(/\s+/g, " ").trim();
	return n.length > t ? n.slice(0, t - 1) + "…" : n;
}
function Gn(e, t) {
	let n = (e) => e && Vn.includes(e.state), r = e?.stages?.[Math.max(0, Number(e.stageIndex) || 0)], i = r?.jobId ? t.find((e) => e.id === r.jobId) : null;
	return n(i) ? i.id : t.find((t) => t.role === "orchestrator" && n(t) && (!e?.sessionId || t.sessionId === e.sessionId))?.id || "";
}
function Kn({ store: e }) {
	let { missions: t, jobs: n, progression: r, booted: i } = V(e, e.selectors.mission), [a, o] = (0, _.useState)(""), s = t?.current || null, c = s ? Gn(s, n) : "", l = s?.stages || [], u = l.length, d = Math.min(Math.max(0, Number(s?.stageIndex) || 0), Math.max(0, u - 1)), f = (s?.reports || []).slice(-10).reverse(), p = String(s?.goal || "").replace(/\s+/g, " ").trim(), m = s ? s.scope ? `${s.scope} — ${p}` : p : "";
	return /* @__PURE__ */ (0, H.jsxs)("section", {
		className: "panel mission",
		id: "p-mission",
		"data-job": c,
		children: [
			/* @__PURE__ */ (0, H.jsxs)("div", {
				className: "phead",
				children: [/* @__PURE__ */ (0, H.jsx)("h2", { children: "Mission" }), /* @__PURE__ */ (0, H.jsx)("span", {
					className: "hint",
					id: "mission-meta",
					children: i ? s ? `${s.state || "—"} · ${s.workShape || "standard"} · Revision ${s.revision || 1} · Stufe ${d + 1}/${u}${s.replanPending ? " · Neuplanung läuft" : ""}` : `${t?.running || 0} laufen · ${t?.blocked || 0} blockiert` : /* @__PURE__ */ (0, H.jsx)("span", {
						className: "skel is-wide",
						role: "status",
						"aria-label": "Mission wird geladen"
					})
				})]
			}),
			/* @__PURE__ */ (0, H.jsxs)("div", {
				className: "mission-body",
				children: [
					/* @__PURE__ */ (0, H.jsx)("div", {
						className: "mission-goal" + (s?.state === "blocked" ? " bad" : ""),
						id: "mission-goal",
						title: m.slice(0, 2e3),
						children: i ? s ? Wn(m) : "Keine Mission. Ein Orchestrator-Auftrag startet eine." : /* @__PURE__ */ (0, H.jsx)("span", {
							className: "skel is-wide",
							role: "status",
							"aria-label": "Mission wird geladen"
						})
					}),
					s && l.length ? /* @__PURE__ */ (0, H.jsx)("div", {
						className: "mission-track",
						"aria-label": "Stufenfortschritt",
						children: l.map((e, t) => {
							let n = String(e.state || "pending"), r = Hn.has(n) ? n : n === "complete_with_errors" ? "failed" : "pending";
							return /* @__PURE__ */ (0, H.jsx)("span", {
								className: `mission-step ${r}${t === d ? " current" : ""}`,
								title: `${e.stage || "Stufe " + (t + 1)}: ${n}`
							}, (e.stage || "s") + "-" + t);
						})
					}) : null,
					/* @__PURE__ */ (0, H.jsxs)("div", {
						className: "mission-grid",
						children: [/* @__PURE__ */ (0, H.jsxs)("div", {
							className: "mission-col",
							children: [/* @__PURE__ */ (0, H.jsx)("div", {
								className: "label",
								children: "Stufen"
							}), /* @__PURE__ */ (0, H.jsxs)("div", {
								className: "mission-stages",
								id: "mission-stages",
								children: [i ? null : /* @__PURE__ */ (0, H.jsx)("div", {
									className: "mission-empty",
									children: /* @__PURE__ */ (0, H.jsx)("span", {
										className: "skel is-wide",
										role: "status",
										"aria-label": "Stufen werden geladen"
									})
								}), s ? l.length ? l.map((e, t) => {
									let i = String(e.state || "pending"), a = Hn.has(i) ? i : i === "complete_with_errors" ? "failed" : "", o = e.jobId ? n.find((t) => t.id === e.jobId) : null, c = Array.isArray(o?.activatedSkills) && o.activatedSkills.length ? o.activatedSkills : (r?.recentActivations || []).filter((t) => e.jobId && t.jobId === e.jobId), l = (r?.recentImpulses || []).find((t) => e.jobId && t.jobId === e.jobId || t.missionId && s.id && t.missionId === s.id && t.summary);
									return /* @__PURE__ */ (0, H.jsxs)(_.Fragment, { children: [
										/* @__PURE__ */ (0, H.jsxs)("div", {
											className: "mission-stage",
											children: [
												/* @__PURE__ */ (0, H.jsx)("span", {
													className: "name",
													children: e.stage || "—"
												}),
												/* @__PURE__ */ (0, H.jsx)("span", {
													className: "dur",
													children: Un(e.durationMs)
												}),
												/* @__PURE__ */ (0, H.jsx)("span", {
													className: `badge ${a}`,
													children: i
												})
											]
										}),
										e.error ? /* @__PURE__ */ (0, H.jsx)("div", {
											className: "mission-error",
											children: e.error
										}) : null,
										e.report ? /* @__PURE__ */ (0, H.jsx)("div", {
											className: "mission-report",
											children: String(e.report).slice(0, 300)
										}) : null,
										c.length ? /* @__PURE__ */ (0, H.jsxs)("div", {
											className: "orch-skill-activated",
											style: { "--fx-c1": c[0]?.animationSpec?.primaryColor || "#38bdf8" },
											children: ["⚡ Fähigkeit aktiviert: ", c.map((e) => `${e.skillName} (Lv.${e.level || 1})`).join(" · ")]
										}) : null,
										l?.summary ? /* @__PURE__ */ (0, H.jsxs)("div", {
											className: "mission-skill-note",
											children: ["✦ ", l.summary]
										}) : null
									] }, e.stage || t);
								}) : /* @__PURE__ */ (0, H.jsx)("div", {
									className: "mission-empty",
									children: "keine Stufen erfasst"
								}) : null]
							})]
						}), /* @__PURE__ */ (0, H.jsxs)("div", {
							className: "mission-col",
							children: [/* @__PURE__ */ (0, H.jsx)("div", {
								className: "label",
								children: "Zwischenberichte"
							}), /* @__PURE__ */ (0, H.jsx)("div", {
								className: "mission-reports",
								id: "mission-reports",
								children: s ? f.length ? f.map((e, t) => /* @__PURE__ */ (0, H.jsxs)("div", {
									className: "mission-report",
									children: [
										/* @__PURE__ */ (0, H.jsxs)("span", {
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
								}, e.id || t)) : /* @__PURE__ */ (0, H.jsx)("div", {
									className: "mission-empty",
									children: "noch kein Zwischenbericht"
								}) : null
							})]
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, H.jsxs)("form", {
				className: "mission-control",
				id: "mission-control",
				onSubmit: async (t) => {
					t.preventDefault();
					let n = a.trim();
					if (!c) e.showToast("Kein aktiver Orchestrator");
					else if (!n) document.getElementById("mission-message")?.focus();
					else try {
						await e.sendMissionMessage(c, n), o("");
					} catch (t) {
						e.showToast("Fehler: " + t.message);
					}
				},
				children: [
					/* @__PURE__ */ (0, H.jsx)("input", {
						id: "mission-message",
						placeholder: "Nachricht an den Orchestrator — Scope ändern, nachfragen",
						autoComplete: "off",
						maxLength: 4e3,
						disabled: !c,
						value: a,
						onChange: (e) => o(e.target.value)
					}),
					/* @__PURE__ */ (0, H.jsx)("button", {
						className: "primary",
						type: "submit",
						id: "mission-send",
						disabled: !c,
						children: "senden"
					}),
					s?.state === "blocked" ? /* @__PURE__ */ (0, H.jsx)("button", {
						className: "primary",
						type: "button",
						id: "mission-resume",
						onClick: async () => {
							if (s?.id) try {
								await e.resumeMission(s.id);
							} catch (t) {
								e.showToast("Fehler: " + t.message);
							}
						},
						children: "fortsetzen"
					}) : null,
					/* @__PURE__ */ (0, H.jsx)("button", {
						className: "ghost",
						type: "button",
						id: "mission-cancel",
						disabled: !c,
						onClick: async () => {
							if (!c) e.showToast("Kein aktiver Orchestrator");
							else if (globalThis.confirm?.("Laufenden Orchestrator abbrechen? Die Kind-Jobs bleiben sichtbar.")) try {
								await e.cancelMissionJob(c);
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
// factory/web/BoardPanel.jsx
function qn(e) {
	return e <= 1e3 ? 288 : 252;
}
function Jn(e) {
	let t = String(e || "").trim();
	if (!t || t === "main") return "Leitstand";
	let n = R(t);
	return n && n !== t ? `${n} (${t})` : t;
}
function Yn({ store: e }) {
	let { threads: t, statuses: n } = V(e, e.selectors.board), [r, i] = (0, _.useState)("all"), [a, o] = (0, _.useState)(""), [s, c] = (0, _.useState)(!1), [l, u] = (0, _.useState)(() => qn(typeof window > "u" ? 1440 : window.innerWidth));
	(0, _.useEffect)(() => {
		if (typeof window > "u") return;
		let e = () => u(qn(window.innerWidth));
		return window.addEventListener("resize", e), () => window.removeEventListener("resize", e);
	}, []);
	let d = (0, _.useMemo)(() => t.slice().reverse(), [t]), f = (0, _.useMemo)(() => {
		let e = 0, t = 0, n = 0;
		for (let r of d) r.status === "closed" ? n += 1 : e += 1, r.pings?.length && (t += 1);
		return {
			all: d.length,
			open: e,
			pings: t,
			closed: n
		};
	}, [d]), p = (0, _.useMemo)(() => {
		let e = /* @__PURE__ */ new Map();
		for (let t of d) {
			let n = [
				t.title,
				t.author,
				R(t.author),
				...(t.pings || []).map((e) => e.role)
			];
			for (let e of t.comments || []) n.push(e.author, R(e.author), e.body);
			e.set(t.id, n.filter(Boolean).join(" ").toLowerCase());
		}
		return e;
	}, [d]), m = (0, _.useMemo)(() => We(a), [a]), h = (0, _.useMemo)(() => d.filter((e) => r === "open" && e.status === "closed" || r === "closed" && e.status !== "closed" || r === "pings" && (!e.pings || !e.pings.length) ? !1 : Ge(p.get(e.id) || "", m)), [
		d,
		r,
		p,
		m
	]), g = /* @__PURE__ */ (0, H.jsxs)("div", {
		className: "board-status-wrap",
		children: [/* @__PURE__ */ (0, H.jsxs)("button", {
			type: "button",
			className: `board-status-toggle ${s ? "is-open" : ""}`,
			onClick: () => c((e) => !e),
			"aria-expanded": s ? "true" : "false",
			children: [
				/* @__PURE__ */ (0, H.jsxs)("span", {
					className: "board-status-label",
					children: [/* @__PURE__ */ (0, H.jsx)("b", { children: "Team-Status" }), /* @__PURE__ */ (0, H.jsx)("span", { children: n.length ? `${n.length} Rollen aktiv` : "noch kein Statusbericht" })]
				}),
				/* @__PURE__ */ (0, H.jsx)("span", {
					className: "board-status-dots",
					"aria-hidden": "true",
					children: n.slice(0, 6).map((e, t) => /* @__PURE__ */ (0, H.jsx)("span", {
						className: `board-role-pill state-${String(e.state || "idle").toLowerCase()}`,
						children: R(e.role) || e.role
					}, e.role || t))
				}),
				/* @__PURE__ */ (0, H.jsx)("span", {
					className: "board-status-chevron",
					children: s ? "▲" : "▼"
				})
			]
		}), s ? /* @__PURE__ */ (0, H.jsx)("div", {
			className: "board-status-list",
			children: n.length ? n.slice(0, 8).map((e, t) => /* @__PURE__ */ (0, H.jsxs)("div", {
				className: "statusline",
				children: [
					/* @__PURE__ */ (0, H.jsx)(zt, {
						role: e.role,
						size: 18
					}),
					/* @__PURE__ */ (0, H.jsx)("b", { children: Jn(e.role) }),
					/* @__PURE__ */ (0, H.jsx)("span", {
						className: "status-state",
						children: e.state
					}),
					/* @__PURE__ */ (0, H.jsx)("span", {
						className: "status-summary",
						children: e.summary
					}),
					e.openTasks?.length ? /* @__PURE__ */ (0, H.jsxs)("span", {
						className: "status-open",
						children: ["offen: ", e.openTasks.join(" · ")]
					}) : null
				]
			}, e.role || t)) : /* @__PURE__ */ (0, H.jsx)("div", {
				className: "statusline",
				children: "Board-Status leer. Beim nächsten Lauf schreibt der Agent ihn."
			})
		}) : null]
	});
	return /* @__PURE__ */ (0, H.jsxs)("section", {
		className: "panel board",
		id: "p-board",
		children: [
			/* @__PURE__ */ (0, H.jsxs)("div", {
				className: "phead",
				children: [/* @__PURE__ */ (0, H.jsx)("h2", { children: "Forum" }), /* @__PURE__ */ (0, H.jsxs)("span", {
					className: "hint",
					id: "board-count",
					children: [
						d.length,
						" Threads · ",
						f.open,
						" offen",
						m.length ? ` · ${h.length} Treffer` : ""
					]
				})]
			}),
			/* @__PURE__ */ (0, H.jsxs)("div", {
				className: "board-toolbar",
				children: [/* @__PURE__ */ (0, H.jsx)("div", {
					className: "board-filters",
					role: "tablist",
					"aria-label": "Forum filtern",
					children: [
						{
							id: "all",
							label: "Alle",
							count: f.all
						},
						{
							id: "open",
							label: "Offen",
							count: f.open
						},
						{
							id: "pings",
							label: "Pings",
							count: f.pings
						},
						{
							id: "closed",
							label: "Ergebnis",
							count: f.closed
						}
					].map((e) => /* @__PURE__ */ (0, H.jsxs)("button", {
						type: "button",
						role: "tab",
						"aria-selected": r === e.id ? "true" : "false",
						className: `chip ${r === e.id ? "on" : ""}`,
						onClick: () => i(e.id),
						children: [
							e.label,
							" ",
							/* @__PURE__ */ (0, H.jsx)("span", {
								className: "board-chip-n",
								children: e.count
							})
						]
					}, e.id))
				}), /* @__PURE__ */ (0, H.jsxs)("div", {
					className: "board-search-wrap",
					children: [/* @__PURE__ */ (0, H.jsx)("input", {
						type: "search",
						className: "board-search",
						value: a,
						onChange: (e) => o(e.target.value),
						placeholder: "Titel, Rollen und alle Antworten durchsuchen…",
						title: "Durchsucht Titel, Autoren, Rollen und jeden Kommentar — nicht nur die letzten drei.",
						"aria-label": "Forum durchsuchen"
					}), a ? /* @__PURE__ */ (0, H.jsx)("button", {
						type: "button",
						className: "board-search-clear",
						onClick: () => o(""),
						"aria-label": "Filter leeren",
						children: "×"
					}) : null]
				})]
			}),
			/* @__PURE__ */ (0, H.jsx)(zn, {
				id: "threads",
				items: h,
				itemHeight: l,
				threshold: 30,
				header: g,
				getKey: (e) => e.id,
				empty: /* @__PURE__ */ (0, H.jsx)("div", {
					className: "thread is-empty",
					children: /* @__PURE__ */ (0, H.jsx)("div", {
						className: "meta",
						children: d.length ? "Keine Threads passend zum aktuellen Filter." : "Forum leer. Offene Punkte und Rückfragen gehören hierher."
					})
				}),
				renderItem: (t) => {
					let n = t.status === "closed" ? "ergebnis" : t.comments?.length ? "antwort" : "frage", r = t.comments || [], i = r.length, a = i ? r[i - 1] : null, o = Math.max(0, i - 1);
					return /* @__PURE__ */ (0, H.jsxs)("div", {
						className: `thread is-${n}`,
						role: "button",
						tabIndex: 0,
						"data-thread": t.id,
						onClick: () => e.openThreadDossier(t.id).catch((t) => e.showToast("Thread nicht lesbar: " + t.message)),
						onKeyDown: (n) => {
							(n.key === "Enter" || n.key === " ") && (n.preventDefault(), e.openThreadDossier(t.id).catch((t) => e.showToast("Thread nicht lesbar: " + t.message)));
						},
						children: [
							/* @__PURE__ */ (0, H.jsxs)("div", {
								className: "who",
								children: [
									/* @__PURE__ */ (0, H.jsx)(zt, {
										role: t.author,
										size: 22
									}),
									/* @__PURE__ */ (0, H.jsx)("span", {
										className: "thread-author",
										children: Jn(t.author)
									}),
									/* @__PURE__ */ (0, H.jsx)("span", {
										className: "meta",
										children: String(t.createdAt || "").slice(11, 16) || "—"
									}),
									/* @__PURE__ */ (0, H.jsx)("span", {
										className: `thread-tag ${n}`,
										children: n
									})
								]
							}),
							/* @__PURE__ */ (0, H.jsx)("h3", { children: t.title }),
							a ? /* @__PURE__ */ (0, H.jsxs)("div", {
								className: "comment thread-latest-comment",
								children: [/* @__PURE__ */ (0, H.jsx)(zt, {
									role: a.author,
									size: 18
								}), /* @__PURE__ */ (0, H.jsxs)("div", {
									className: "txt",
									children: [
										/* @__PURE__ */ (0, H.jsx)("b", { children: Jn(a.author) }),
										/* @__PURE__ */ (0, H.jsx)("span", { children: a.body }),
										o > 0 ? /* @__PURE__ */ (0, H.jsxs)("span", {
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
							t.pings?.length ? /* @__PURE__ */ (0, H.jsx)("div", {
								className: "receipt-strip",
								"aria-label": "Zustellung",
								children: t.pings.map((e) => {
									let n = (t.receipts || {})[e.role] || {}, r = n.answeredAt ? "done" : n.seenAt ? "seen" : n.fetchedAt ? "fetched" : "open", i = {
										open: "zugestellt",
										fetched: "abgerufen",
										seen: "gelesen",
										done: "geantwortet"
									}[r];
									return /* @__PURE__ */ (0, H.jsxs)("span", {
										className: `ping ${r}`,
										children: [
											/* @__PURE__ */ (0, H.jsx)("i", { "aria-hidden": "true" }),
											/* @__PURE__ */ (0, H.jsx)("span", { children: e.role }),
											/* @__PURE__ */ (0, H.jsx)("span", {
												className: "ping-state",
												children: i
											})
										]
									}, e.role);
								})
							}) : null,
							/* @__PURE__ */ (0, H.jsxs)("div", {
								className: "thread-foot",
								children: [
									/* @__PURE__ */ (0, H.jsxs)("span", { children: [
										i,
										" ",
										i === 1 ? "Antwort" : "Antworten"
									] }),
									t.pings?.length ? /* @__PURE__ */ (0, H.jsxs)("span", { children: ["· ", t.pings.map((e) => "@" + e.role).join(" ")] }) : null,
									/* @__PURE__ */ (0, H.jsxs)("span", {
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
// factory/web/LedgerPanel.jsx
function Xn({ store: e }) {
	let { jobs: t, progression: n } = V(e, e.selectors.ledger), r = (0, _.useMemo)(() => {
		let e = /* @__PURE__ */ new Map();
		for (let t of n?.recentImpulses || []) t?.jobId && !e.has(t.jobId) && e.set(t.jobId, t);
		return e;
	}, [n]);
	return /* @__PURE__ */ (0, H.jsxs)("section", {
		className: "panel ledger",
		id: "p-ledger",
		children: [
			/* @__PURE__ */ (0, H.jsxs)("div", {
				className: "phead",
				children: [
					/* @__PURE__ */ (0, H.jsx)("h2", { children: "Vorgänge" }),
					/* @__PURE__ */ (0, H.jsx)("div", {
						className: "pact",
						children: /* @__PURE__ */ (0, H.jsx)("button", {
							className: "ghost",
							id: "jobtable-open",
							type: "button",
							onClick: () => e.openJobTableDossier("jobtable-open"),
							children: "tabelle"
						})
					}),
					/* @__PURE__ */ (0, H.jsx)("span", {
						className: "hint",
						children: "Klick öffnet die Akte"
					})
				]
			}),
			/* @__PURE__ */ (0, H.jsx)(zn, {
				id: "jobs",
				className: "rows",
				items: t,
				itemHeight: 46,
				threshold: 40,
				getKey: (e) => e.id,
				empty: /* @__PURE__ */ (0, H.jsx)("div", {
					className: "row",
					children: /* @__PURE__ */ (0, H.jsx)("span", {
						className: "id",
						children: "noch keine Vorgänge"
					})
				}),
				renderItem: (t) => {
					let n = On(t), i = Et(t), a = r.get(t.id) || (t.sourceJobId ? r.get(t.sourceJobId) : null);
					return /* @__PURE__ */ (0, H.jsxs)("div", {
						className: "row",
						role: "button",
						tabIndex: 0,
						"data-job": t.id,
						onClick: () => e.openJobDossier(t.id).catch((t) => e.showToast("Akte nicht lesbar: " + t.message)),
						onKeyDown: (n) => {
							(n.key === "Enter" || n.key === " ") && (n.preventDefault(), e.openJobDossier(t.id).catch((t) => e.showToast("Akte nicht lesbar: " + t.message)));
						},
						children: [
							/* @__PURE__ */ (0, H.jsxs)("span", {
								className: "who",
								children: [
									/* @__PURE__ */ (0, H.jsx)(zt, {
										role: t.role,
										size: 20
									}),
									/* @__PURE__ */ (0, H.jsx)("span", {
										className: "role",
										children: t.role
									}),
									/* @__PURE__ */ (0, H.jsx)("span", {
										className: "ledger-step-tag",
										title: `Arbeitsschritt: ${i.label}`,
										children: i.label
									}),
									String(t.jobKind || "work") === "skill_outjob" ? /* @__PURE__ */ (0, H.jsx)("span", {
										className: "ledger-outjob-tag",
										children: "⚒ Outjob"
									}) : null,
									Array.isArray(t.activatedSkills) && t.activatedSkills.length ? /* @__PURE__ */ (0, H.jsxs)("span", {
										className: "ledger-act-tag",
										children: [
											"⚡ ",
											t.activatedSkills.length,
											" Fähigkeit aktiviert"
										]
									}) : null
								]
							}),
							/* @__PURE__ */ (0, H.jsxs)("span", {
								className: "id",
								title: a?.summary || t.task || t.id,
								children: [t.id, a?.summary ? /* @__PURE__ */ (0, H.jsxs)("span", {
									className: "ledger-learn-line",
									children: ["✦ ", a.summary]
								}) : null]
							}),
							/* @__PURE__ */ (0, H.jsx)("span", {
								className: "time",
								children: je(t)
							}),
							/* @__PURE__ */ (0, H.jsxs)("span", {
								className: `badge ${n}`,
								children: [n, t.exit === null || t.exit === void 0 ? "" : ` ${t.exit}`]
							})
						]
					});
				}
			}),
			/* @__PURE__ */ (0, H.jsxs)("div", {
				className: "hints",
				children: [
					/* @__PURE__ */ (0, H.jsx)("b", { children: "1" }),
					" Netz · ",
					/* @__PURE__ */ (0, H.jsx)("b", { children: "c" }),
					" Chat · ",
					/* @__PURE__ */ (0, H.jsx)("b", { children: "2" }),
					" Vorgänge · ",
					/* @__PURE__ */ (0, H.jsx)("b", { children: "3" }),
					" Forum · ",
					/* @__PURE__ */ (0, H.jsx)("b", { children: "4" }),
					" Strom · ",
					/* @__PURE__ */ (0, H.jsx)("b", { children: "5" }),
					" Routing · ",
					/* @__PURE__ */ (0, H.jsx)("b", { children: "/" }),
					" Auftrag · ",
					/* @__PURE__ */ (0, H.jsx)("b", { children: "p" }),
					" Pause · ",
					/* @__PURE__ */ (0, H.jsx)("b", { children: "r" }),
					" Neu"
				]
			})
		]
	});
}
// factory/web/TracePanel.jsx
var Zn = [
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
function Qn(e) {
	return Fn(e);
}
function $n(e) {
	let t = String(e?.type || "");
	if (!t.startsWith("routing.") && !t.startsWith("llm.")) return null;
	let n = e?.payload && typeof e.payload == "object" ? e.payload : e, r = n?.key || n?.keyId || e?.key;
	return r ? {
		key: String(r),
		model: String(n?.model || n?.modell || e?.model || ""),
		status: n?.status ?? null,
		at: e?.t || "",
		type: t
	} : null;
}
function er({ store: e, stageBridge: t }) {
	let { events: n, filter: r, paused: i, connection: a, lastEventId: o, traceError: s } = V(e, e.selectors.trace), [c, l] = (0, _.useState)(!1), [u, d] = (0, _.useState)(0), [f, p] = (0, _.useState)(0), m = (0, _.useMemo)(() => (n || []).map($n).find(Boolean) || null, [n]), h = a?.state || "reconnecting", g = h !== "live", v = h === "offline" ? `Datenlücke: Verbindung getrennt (${a?.error || "Daemon nicht erreichbar"})` : h === "reconnecting" ? `Live-Strom wird verbunden — Replay läuft ab ID ${a?.lastEventId || o}` : `Datenstand veraltet — Fallback aktiv (${a?.error || "keine neuen Live-Ereignisse"})`, y = () => {
		let n = !i;
		e.setPaused(n), n ? t?.pauseScheduler?.() : t?.resumeScheduler?.();
	}, b = (0, _.useCallback)((e) => {
		l(e), e || d(0);
	}, []), x = (0, _.useCallback)((e) => {
		d((t) => t + e);
	}, []), S = () => {
		l(!1), d(0), p((e) => e + 1);
	}, C = (t) => {
		l(!1), d(0), p((e) => e + 1), e.loadTrace(t);
	};
	return /* @__PURE__ */ (0, H.jsxs)("section", {
		className: "panel trace",
		id: "p-trace",
		"data-scroll-locked": c ? "1" : "0",
		children: [
			/* @__PURE__ */ (0, H.jsxs)("div", {
				className: "phead",
				children: [
					/* @__PURE__ */ (0, H.jsx)("h2", { children: "Strom" }),
					/* @__PURE__ */ (0, H.jsx)("div", {
						className: "chips",
						id: "filters",
						children: Zn.map((e) => /* @__PURE__ */ (0, H.jsx)("button", {
							className: "chip" + (r === e.id ? " on" : ""),
							"data-f": e.id,
							type: "button",
							onClick: () => C(e.id),
							children: e.label
						}, e.id))
					}),
					/* @__PURE__ */ (0, H.jsx)("button", {
						className: "ghost" + (i ? " on" : ""),
						id: "pause",
						type: "button",
						onClick: y,
						children: i ? "läuft weiter" : "pausieren"
					})
				]
			}),
			m ? /* @__PURE__ */ (0, H.jsxs)("button", {
				type: "button",
				className: "trace-key-float",
				title: `${m.key} · ${m.model || "Modell offen"} · ${m.type}`,
				onPointerEnter: () => e.setState({ focusKey: m.key }),
				onPointerLeave: () => e.setState({ focusKey: null }),
				onClick: () => {
					e.setStageView?.("router"), e.setState({ focusKey: m.key });
				},
				children: [
					/* @__PURE__ */ (0, H.jsx)("span", {
						className: "trace-key-kicker",
						children: "SCHLÜSSEL"
					}),
					/* @__PURE__ */ (0, H.jsx)("b", { children: m.key.length > 18 ? m.key.slice(0, 17) + "…" : m.key }),
					/* @__PURE__ */ (0, H.jsx)("small", { children: m.model ? m.model.split("/").pop().slice(0, 20) : "Routing" })
				]
			}) : null,
			/* @__PURE__ */ (0, H.jsxs)("div", {
				className: "ev head",
				"aria-hidden": "true",
				children: [
					/* @__PURE__ */ (0, H.jsx)("span", {
						className: "t",
						children: "Zeit"
					}),
					/* @__PURE__ */ (0, H.jsx)("span", {
						className: "type",
						children: "Typ"
					}),
					/* @__PURE__ */ (0, H.jsx)("span", {
						className: "msg",
						children: "Detail"
					})
				]
			}),
			/* @__PURE__ */ (0, H.jsx)("div", {
				className: "trace-gap" + (h === "offline" ? " bad" : ""),
				id: "trace-gap",
				hidden: !g,
				children: g ? v : ""
			}),
			c ? /* @__PURE__ */ (0, H.jsxs)("div", {
				className: "trace-lock-bar",
				id: "trace-scroll-lock",
				role: "status",
				"aria-live": "polite",
				children: [/* @__PURE__ */ (0, H.jsxs)("span", {
					className: "trace-lock-label",
					children: [
						/* @__PURE__ */ (0, H.jsx)("i", {
							className: "trace-lock-dot",
							"aria-hidden": "true"
						}),
						"Scroll-Sperre aktiv",
						u > 0 ? ` · ${u} neu` : " · Leseposition fixiert"
					]
				}), /* @__PURE__ */ (0, H.jsx)("button", {
					type: "button",
					className: "ghost trace-lock-btn",
					id: "trace-jump-live",
					onClick: S,
					children: "Zum Neuesten ↑"
				})]
			}) : null,
			/* @__PURE__ */ (0, H.jsx)(zn, {
				id: "events",
				className: "stream",
				ariaLive: "polite",
				items: n,
				itemHeight: 25,
				threshold: 40,
				preserveScrollOnPrepend: !0,
				resetKey: r,
				scrollToTopSeq: f,
				onScrollLockChange: b,
				onPrependedWhileLocked: x,
				getKey: (e, t) => e.id == null ? `ev-${e.t || ""}-${e.type || ""}-${t}` : `ev-${e.id}`,
				empty: s ? /* @__PURE__ */ (0, H.jsx)("div", {
					className: "row",
					children: /* @__PURE__ */ (0, H.jsx)("span", {
						className: "meta",
						children: s
					})
				}) : null,
				renderItem: (e) => /* @__PURE__ */ (0, H.jsxs)("div", {
					className: "ev" + (e._fresh ? " fresh" : ""),
					"data-kind": kn(e.type),
					"data-event-id": e.id == null ? void 0 : String(e.id),
					children: [
						/* @__PURE__ */ (0, H.jsx)("span", {
							className: "t",
							children: String(e.t || "").slice(11, 19)
						}),
						/* @__PURE__ */ (0, H.jsx)("span", {
							className: "type",
							children: e.type
						}),
						/* @__PURE__ */ (0, H.jsx)("span", {
							className: "msg",
							children: Qn(e)
						})
					]
				})
			})
		]
	});
}
// factory/web/DockComposer.jsx
var tr = R("orchestrator");
function nr({ store: e, onDockMeasure: t }) {
	let { entryMode: n, roles: r, sessions: i, workspaces: a, selectedSessionId: o, selectedWorkspace: s, projectLabel: c, jobs: l, intakePreview: u } = V(e, e.selectors.composer), { activeRailTab: d, activeMonitorTab: f, stageView: p } = V(e, e.selectors.layout), m = (0, _.useRef)(null), h = (0, _.useRef)(!1), [g, v] = (0, _.useState)(!1), [y, b] = (0, _.useState)(!1), [x, S] = (0, _.useState)(""), [C, w] = (0, _.useState)(""), [T, E] = (0, _.useState)("orchestrator"), [D, O] = (0, _.useState)(""), [k, A] = (0, _.useState)(""), j = n === "orchestrator", M = j && r.includes("orchestrator") ? ["orchestrator"] : r;
	(0, _.useEffect)(() => {
		M.includes(T) || (M.includes("orchestrator") ? E("orchestrator") : M.length && E(M[0]));
	}, [M, T]);
	let ee = ze(x, C);
	(0, _.useEffect)(() => {
		j && e.previewIntake?.(ee);
	}, [
		j,
		ee,
		e
	]), (0, _.useEffect)(() => {
		if (t?.(m.current), typeof ResizeObserver == "function" && m.current) {
			let e = new ResizeObserver(() => t?.(m.current));
			return e.observe(m.current), () => e.disconnect();
		}
	}, [t, g]);
	let N = i.find((e) => e.id === o), P = j ? Pe(l, o) : null, te = u?.text === ee ? u.lane : void 0, ne = j ? Le({
		lane: te,
		live: !!P
	}) : "Einreihen", re = j ? Re(te, tr) : "", F = a.filter((e) => e.available), ie = [...new Set(i.map((e) => String(e.project || "").trim()).filter(Boolean))];
	return /* @__PURE__ */ (0, H.jsxs)("div", {
		className: "dock",
		ref: m,
		children: [/* @__PURE__ */ (0, H.jsxs)("nav", {
			className: "tabs",
			"aria-label": "Bereiche",
			children: [
				/* @__PURE__ */ (0, H.jsx)("a", {
					href: "#p-net",
					onClick: () => e.setStageView?.("swarm"),
					children: "Schwarm"
				}),
				/* @__PURE__ */ (0, H.jsx)("a", {
					href: "#p-orch-chat",
					onClick: () => e.setRailTab("chat"),
					children: "Büro"
				}),
				/* @__PURE__ */ (0, H.jsx)("a", {
					href: "#p-ledger",
					onClick: () => e.setMonitorTab("ledger"),
					children: "Vorgänge"
				}),
				/* @__PURE__ */ (0, H.jsx)("a", {
					href: "#p-board",
					onClick: () => e.setRailTab("mission"),
					children: "Forum"
				}),
				/* @__PURE__ */ (0, H.jsx)("a", {
					href: "#p-trace",
					onClick: () => e.setMonitorTab("trace"),
					children: "Strom"
				}),
				/* @__PURE__ */ (0, H.jsx)("a", {
					href: "#p-net",
					onClick: () => e.setStageView?.("router"),
					children: "Routing"
				})
			]
		}), /* @__PURE__ */ (0, H.jsxs)("div", {
			className: "dock-bar",
			children: [/* @__PURE__ */ (0, H.jsxs)("nav", {
				className: "dock-nav",
				"aria-label": "Werkzeuge",
				children: [
					/* @__PURE__ */ (0, H.jsx)("button", {
						type: "button",
						className: "dock-nav-btn" + (p === "swarm" ? " on" : ""),
						onClick: () => {
							e.setStageView?.("swarm"), e.setState({ focusAgent: null }), document.getElementById("p-net")?.scrollIntoView({ block: "nearest" });
						},
						children: "Bühne"
					}),
					/* @__PURE__ */ (0, H.jsx)("button", {
						type: "button",
						className: "dock-nav-btn" + (d === "chat" ? " on" : ""),
						onClick: () => e.setRailTab("chat"),
						children: "Büro"
					}),
					/* @__PURE__ */ (0, H.jsx)("button", {
						type: "button",
						className: "dock-nav-btn" + (d === "mission" ? " on" : ""),
						onClick: () => e.setRailTab("mission"),
						children: "Forum"
					}),
					/* @__PURE__ */ (0, H.jsx)("button", {
						type: "button",
						className: "dock-nav-btn" + (d === "monitor" && f === "ledger" ? " on" : ""),
						onClick: () => e.setMonitorTab("ledger"),
						children: "Vorgänge"
					}),
					/* @__PURE__ */ (0, H.jsx)("button", {
						type: "button",
						className: "dock-nav-btn" + (d === "monitor" && f === "trace" ? " on" : ""),
						onClick: () => e.setMonitorTab("trace"),
						children: "Strom"
					}),
					/* @__PURE__ */ (0, H.jsx)("button", {
						type: "button",
						className: "dock-nav-btn" + (p === "router" ? " on" : ""),
						onClick: () => e.setStageView?.("router"),
						children: "Routing"
					}),
					/* @__PURE__ */ (0, H.jsx)("button", {
						type: "button",
						className: "dock-nav-btn" + (d === "monitor" && f === "sessions" ? " on" : ""),
						onClick: () => e.setMonitorTab("sessions"),
						children: "Sessions"
					})
				]
			}), /* @__PURE__ */ (0, H.jsxs)("div", {
				className: "composer" + (g ? " expanded" : ""),
				children: [/* @__PURE__ */ (0, H.jsxs)("form", {
					id: "jobform",
					className: g ? "expanded" : "",
					onSubmit: async (t) => {
						if (t.preventDefault(), !h.current) {
							if (!x.trim()) e.showToast("Auftrag fehlt"), document.getElementById("task")?.focus();
							else {
								h.current = !0, b(!0);
								try {
									if (T === "orchestrator") {
										let t = await e.sendOrchestratorChat(ee);
										if (t?.lane === "chat" && e.setRailTab?.("chat"), !t) return;
									} else if (!await e.submitJob({
										role: T,
										task: x,
										context: C
									})) return;
									S(""), w("");
								} catch (t) {
									e.showToast("Fehler: " + t.message);
								} finally {
									h.current = !1, b(!1);
								}
							}
						}
					},
					children: [
						/* @__PURE__ */ (0, H.jsxs)("div", {
							className: "crow",
							children: [
								/* @__PURE__ */ (0, H.jsx)("input", {
									id: "task",
									placeholder: j ? P ? "Nachricht an den laufenden Orchestrator …" : "Auftrag, Frage oder Mission …" : "Schnellauftrag — / fokussiert",
									autoComplete: "off",
									required: !0,
									value: x,
									onChange: (e) => S(e.target.value)
								}),
								/* @__PURE__ */ (0, H.jsx)("button", {
									className: "primary",
									type: "submit",
									disabled: y,
									"aria-busy": y ? "true" : "false",
									title: j ? P ? "Sendet eine Nachricht an den laufenden Orchestrator." : `${tr} entscheidet: Direktantwort, einzelner Job oder Mission.` : "Reiht einen einzelnen Job ein.",
									children: ne
								}),
								/* @__PURE__ */ (0, H.jsx)("button", {
									className: "ghost more",
									type: "button",
									id: "composer-more",
									"aria-expanded": g ? "true" : "false",
									"aria-controls": "jobform",
									onClick: () => v((e) => !e),
									children: g ? "Weniger" : "Optionen"
								})
							]
						}),
						j ? /* @__PURE__ */ (0, H.jsxs)("div", {
							className: "crow-secondary",
							children: [/* @__PURE__ */ (0, H.jsx)("span", {
								className: "dock-mode",
								children: P ? "Laufende Mission · Sendet an den Orchestrator" : re ? `Nächster Schritt: ${re}` : `Neuer Auftrag · ${tr} entscheidet über die Lane`
							}), /* @__PURE__ */ (0, H.jsx)("button", {
								className: "ghost dock-second-mission",
								type: "button",
								id: "hierarchy",
								disabled: y,
								title: "Startet bewusst eine zweite Mission — auch während eine läuft.",
								onClick: async () => {
									if (h.current) return;
									let t = ze(x, C);
									if (!t) e.showToast("Ziel in das Auftragsfeld schreiben"), document.getElementById("task")?.focus();
									else if (!P || globalThis.confirm?.("In dieser Session läuft bereits ein Orchestrator. Trotzdem eine zweite Mission starten?")) {
										h.current = !0, b(!0);
										try {
											await e.startMission({ goal: t }) && (S(""), w(""));
										} catch (t) {
											e.showToast("Fehler: " + t.message);
										} finally {
											h.current = !1, b(!1);
										}
									}
								},
								children: "Neue Mission"
							})]
						}) : null,
						/* @__PURE__ */ (0, H.jsxs)("div", {
							className: "cadv",
							children: [
								/* @__PURE__ */ (0, H.jsx)("select", {
									id: "role",
									"aria-label": "Rolle",
									value: T,
									onChange: (e) => E(e.target.value),
									children: M.map((e) => /* @__PURE__ */ (0, H.jsx)("option", {
										value: e,
										children: e
									}, e))
								}),
								/* @__PURE__ */ (0, H.jsxs)("select", {
									id: "session",
									"aria-label": "Session",
									value: o,
									onChange: (t) => e.selectSession(t.target.value),
									children: [/* @__PURE__ */ (0, H.jsx)("option", {
										value: "",
										children: "ohne Session"
									}), i.map((e) => /* @__PURE__ */ (0, H.jsx)("option", {
										value: e.id,
										children: `${e.name}${e.project ? " · " + e.project : ""}${e.workspace ? " · " + e.workspace : ""} (${e.bytes}/${e.budgetBytes} B)${e.state === "active" ? "" : ` · Archiv (${e.daysLeft ?? 0} T)`}`
									}, e.id))]
								}),
								/* @__PURE__ */ (0, H.jsx)("select", {
									id: "workspace",
									"aria-label": "Workspace",
									disabled: !!N,
									value: N ? N.workspace || "" : s,
									onChange: (t) => e.setState({ selectedWorkspace: t.target.value }),
									title: N ? N.workspace ? `Session ist an Workspace ${N.workspace} gebunden.` : "Session hat keinen zusaetzlichen Workspace; Bindung bleibt /project." : F.length ? "Workspace fuer neue Sessions; read-only oder explizit schreibbar je Eintrag. Bestehende Sessions behalten ihre Bindung." : "Kein zusaetzlicher Workspace konfiguriert; neue Sessions laufen gegen /project.",
									children: a.length ? /* @__PURE__ */ (0, H.jsxs)(H.Fragment, { children: [/* @__PURE__ */ (0, H.jsx)("option", {
										value: "",
										children: "— Standard /project —"
									}), a.map((e) => /* @__PURE__ */ (0, H.jsx)("option", {
										value: e.id,
										disabled: !e.available,
										children: `${e.label}${e.readOnly ? " · read-only" : " · schreibbar"}${e.available ? "" : " · nicht verfügbar"}`
									}, e.id))] }) : /* @__PURE__ */ (0, H.jsx)("option", {
										value: "",
										disabled: !0,
										children: "kein zusätzlicher Workspace konfiguriert"
									})
								}),
								/* @__PURE__ */ (0, H.jsx)("input", {
									id: "project",
									list: "project-list",
									placeholder: "Projekt / Label",
									autoComplete: "off",
									title: "Projektlabel fuer die Session; der Workspace wird oben ausgewaehlt (ohne Auswahl /project).",
									value: c,
									onChange: (t) => e.setState({ projectLabel: t.target.value })
								}),
								/* @__PURE__ */ (0, H.jsx)("datalist", {
									id: "project-list",
									children: ie.map((e) => /* @__PURE__ */ (0, H.jsx)("option", { value: e }, e))
								}),
								/* @__PURE__ */ (0, H.jsx)("input", {
									id: "context",
									placeholder: "Kontextrahmen (optional)",
									autoComplete: "off",
									value: C,
									onChange: (e) => w(e.target.value)
								}),
								/* @__PURE__ */ (0, H.jsx)("button", {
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
								/* @__PURE__ */ (0, H.jsx)("button", {
									className: "ghost",
									type: "button",
									id: "close-session",
									onClick: async () => {
										if (!o) {
											e.showToast("Keine Session ausgewaehlt");
											return;
										}
										let t = Number(N?.retentionDays) || 30;
										if (globalThis.confirm?.(`Session archivieren? Sie bleibt ${t} Tage wiederherstellbar; die Notizen bleiben erhalten.`)) try {
											await e.closeActiveSession();
										} catch (t) {
											e.showToast("Fehler: " + t.message);
										}
									},
									children: "Archivieren"
								}),
								/* @__PURE__ */ (0, H.jsx)("button", {
									className: "ghost",
									type: "button",
									id: "swarm",
									disabled: y,
									onClick: async () => {
										if (!h.current) {
											if (!x.trim()) e.showToast("Ziel in das Auftragsfeld schreiben"), document.getElementById("task")?.focus();
											else {
												h.current = !0, b(!0);
												try {
													await e.startSwarm({
														goal: x,
														role: T || (j ? "orchestrator" : "")
													}) && S("");
												} catch (t) {
													e.showToast("Fehler: " + t.message);
												} finally {
													h.current = !1, b(!1);
												}
											}
										}
									},
									children: "Schwarm"
								})
							]
						})
					]
				}), /* @__PURE__ */ (0, H.jsxs)("form", {
					id: "boardform",
					onSubmit: async (t) => {
						t.preventDefault();
						try {
							await e.postBoard({
								body: D,
								mentions: k
							}), O(""), A("");
						} catch (t) {
							e.showToast("Fehler: " + t.message);
						}
					},
					children: [
						/* @__PURE__ */ (0, H.jsx)("input", {
							id: "body",
							placeholder: "Offener Punkt ins Forum",
							autoComplete: "off",
							required: !0,
							value: D,
							onChange: (e) => O(e.target.value)
						}),
						/* @__PURE__ */ (0, H.jsx)("input", {
							id: "mentions",
							placeholder: "pings: crosscheck, editor",
							autoComplete: "off",
							value: k,
							onChange: (e) => A(e.target.value)
						}),
						/* @__PURE__ */ (0, H.jsx)("button", {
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
function rr(e, t, n, r = t) {
	let i = Number(e);
	return Number.isFinite(i) ? Math.max(t, Math.min(n, i)) : r;
}
function ir(e) {
	let t = rr(e, 0, 10, 1);
	return Number(((t - 1) * .03).toFixed(4));
}
function ar(e) {
	return String(Number.isInteger(e) ? e : Number(e.toFixed(2)));
}
function or(e) {
	let t = rr(e, 0, 10, 1), n = ir(t);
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
		label: `${ar(t)} · ${r}`,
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
var sr = { "Content-Type": "application/json" }, cr = [
	"Basis",
	"Lesen",
	"Analyse",
	"Push + PR",
	"Manuell",
	"Blockiert"
], lr = [
	"is-base",
	"is-muted",
	"is-muted",
	"is-ready",
	"is-warn",
	"is-danger"
];
function ur(e) {
	return "<span class=\"gh-kicker\">" + w(e) + "</span>";
}
function dr(e, t = "") {
	return "<span class=\"gh-pill" + (t ? " " + t : "") + "\">" + w(e) + "</span>";
}
function fr(e) {
	let [t, ...n] = String(e || "").split("	");
	return t ? w(t) + (n.length ? " · " + w(n.join(" ")) : "") : "kein Commit gelesen";
}
function pr({ heading: e = !0 } = {}) {
	return (e ? "<h2>GitHub</h2>" : "") + "<div class=\"gh-console\" data-section=\"github\"><section class=\"gh-account\" aria-label=\"GitHub-Verbindung\"><span class=\"gh-account-mark\" aria-hidden=\"true\">GH</span><div class=\"gh-account-copy\">" + ur("Verbindung") + "<strong id=\"gh-status\">Status wird geladen …</strong><small id=\"gh-status-detail\">OAuth und lokale gh-Sitzung werden geprüft.</small></div><div class=\"gh-account-actions\"><button class=\"primary\" id=\"gh-connect\">GitHub verbinden</button><button class=\"ghost\" id=\"gh-import\">gh übernehmen</button><button class=\"ghost gh-icon\" id=\"gh-refresh\" title=\"Status und Branches neu laden\" aria-label=\"Aktualisieren\">↻</button><button class=\"ghost\" id=\"gh-logout\">trennen</button></div></section><p class=\"gh-hint\" id=\"gh-hint\">OAuth und lokale Sitzung werden getrennt geprüft. Tokens bleiben auf dem Server.</p><div id=\"gh-repos\" class=\"gh-repo-list\"></div><details class=\"gh-discover\" id=\"gh-discover\"><summary>" + ur("Weiteres Repository") + "<span>verbinden</span></summary><div id=\"gh-available\"></div></details></div>";
}
function mr(e) {
	let t = e.factoryTrusted === !0;
	return "<article class=\"gh-repo\" data-id=\"" + w(e.id) + "\"><header class=\"gh-repo-head\"><div class=\"gh-repo-title\">" + ur("Repository") + "<h3 title=\"" + w(e.fullName) + "\">" + w(e.fullName) + "</h3></div>" + dr("verbunden", "is-live") + "</header><div class=\"gh-repo-meta\"><span>Basis <b>" + w(e.defaultBranch) + "</b></span><span class=\"gh-sep\" aria-hidden=\"true\">·</span><span>Git-QA bleibt bis zum Opt-in read-only</span></div><div class=\"gh-toolbar\"><button class=\"primary gh-overview-btn\">Branches &amp; PRs</button><button class=\"ghost gh-sync\">Sync</button><button class=\"ghost gh-list\">Worktrees</button></div><div class=\"gh-overview\" aria-live=\"polite\"></div><details class=\"gh-details\"><summary>Worktrees, Vertrauen und Zugang</summary><div class=\"gh-worktree-form\"><input class=\"gh-branch\" placeholder=\"Branch für Worktree\" autocomplete=\"off\" aria-label=\"Branch für Worktree\"><button class=\"ghost gh-add\">Worktree anlegen</button></div><div class=\"gh-wt\"></div><label class=\"gh-switch\"><input type=\"checkbox\" class=\"gh-trust\"" + (t ? " checked" : "") + "><span class=\"gh-switch-copy\"><b>GitHub der Factory anvertrauen</b><small>Erlaubt Git-QA-Pushes nur auf <code>factory/integration/&lt;branch&gt;</code>. <code>main</code> bleibt gesperrt.</small></span><span class=\"gh-pill gh-trust-state\">" + (t ? "vertraut" : "read-only") + "</span></label></details><section class=\"gh-qa\" aria-label=\"Git-QA\"><div class=\"gh-section-head\"><div>" + ur("Git-QA") + "<strong>Optional. Standard ist read-only.</strong></div><span class=\"gh-pill\">max 3 Worker</span></div><div class=\"gh-qa-actions\"><button class=\"ghost gh-plan\">Plan erstellen</button><button class=\"primary gh-run\" disabled>Prüfen &amp; starten</button></div><div class=\"gh-plan-out\"><p class=\"gh-empty\">Noch kein Plan. „Plan erstellen“ liest nur.</p></div></section></article>";
}
function hr(e) {
	let t = e.primary ? "Haupt-Klon" : e.managed ? "verwaltet" : "extern";
	return "<div class=\"gh-wt-row\"><span class=\"gh-wt-branch\">" + w(e.branch || (e.detached ? "detached" : "?")) + "</span><span class=\"gh-wt-label\">" + w(t) + "</span><span class=\"gh-wt-path\" title=\"" + w(e.path) + "\">" + w(e.path) + "</span>" + (e.managed && !e.primary ? "<button class=\"ghost gh-remove\" data-path=\"" + w(e.path) + "\">entfernen</button>" : "") + "</div>";
}
function gr(e, t) {
	e && (e.innerHTML = (t || []).map(hr).join("") || "<span class=\"gh-empty\">Keine Worktrees.</span>");
}
function _r(e) {
	let t = C("gh-status");
	if (!t) return;
	let n = e.connected === !0, r = e.gh?.available === !0, i = e.configured === !0, a = e.repos || [];
	t.textContent = n ? e.login : i ? "nicht verbunden" : r ? "lokale gh-Sitzung bereit" : "nicht verbunden";
	let o = C("gh-status-detail");
	if (o) {
		let t = a.length === 1 ? "1 Repository" : a.length + " Repositories";
		o.textContent = n ? "gh: " + (e.gh?.login || "bereit") + " · " + t + " verbunden" : i ? "OAuth ist eingerichtet; die Verbindung fehlt noch." : r ? "OAuth ist nicht konfiguriert. Die lokale gh-Sitzung ist der aktive Weg." : "OAuth fehlt und gh ist nicht angemeldet.";
	}
	let s = C("gh-hint");
	s && (s.textContent = n ? "Branches werden gegen die Basis gelesen. Sync ist der einzige Schreibzugriff auf das Remote." : r ? "gh ist lokal angemeldet. „gh übernehmen“ importiert die Sitzung serverseitig, ohne Token im Browser." : "OAuth oder gh nötig. Klone und Worktrees liegen unter dem Datenverzeichnis, nie im Projekt.");
	let c = C("gh-connect");
	c && (c.hidden = n, c.disabled = n || !i, c.title = i ? "OAuth-Fenster öffnen" : "OAuth-App fehlt: GITHUB_CLIENT_ID und GITHUB_CLIENT_SECRET setzen");
	let l = C("gh-import");
	l && (l.hidden = n, l.disabled = n || !r, l.title = r ? "Lokale gh-Anmeldung serverseitig übernehmen" : "gh ist nicht verfügbar oder nicht angemeldet"), document.querySelector(".gh-account-actions")?.classList.toggle("is-connected", n);
	let u = C("gh-logout");
	u && (u.disabled = !n);
	let d = C("gh-refresh");
	d && (d.disabled = !i && !n && !r);
	let f = C("gh-repos");
	if (f && (f.innerHTML = a.map(mr).join("") || "<div class=\"gh-empty gh-empty-box\"><b>Kein Repository verbunden.</b><span>Öffne „Weiteres Repository“ und verbinde eines.</span></div>", !a.length)) {
		let e = C("gh-discover");
		e && (e.open = !0);
	}
}
function vr(e) {
	return e.isBase ? {
		label: "Basis",
		state: "is-base",
		level: 0
	} : e.conflict ? {
		label: "Konflikt",
		state: "is-danger",
		level: 2
	} : Number(e.deletedFiles) > 0 ? {
		label: "Löschung",
		state: "is-warn",
		level: 4
	} : Number(e.ahead) > 0 ? {
		label: "bereit",
		state: "is-ready",
		level: 3
	} : {
		label: "leer",
		state: "is-muted",
		level: 1
	};
}
function yr(e) {
	return e ? e.merged ? "<span class=\"gh-pill is-muted\">PR #" + w(e.number) + " merged</span>" : e.state === "open" ? "<a class=\"gh-pr-link\" href=\"" + w(e.htmlUrl) + "\" target=\"_blank\" rel=\"noopener\">PR #" + w(e.number) + " <span aria-hidden=\"true\">↗</span></a>" : "<span class=\"gh-pill is-muted\">PR #" + w(e.number) + " closed</span>" : "";
}
function br(e, t) {
	if (!e) return;
	if (!t || !Array.isArray(t.branches)) {
		e.innerHTML = "<p class=\"gh-empty\">Keine Branch-Daten.</p>";
		return;
	}
	let n = t.branches, r = (t.pulls || []).filter((e) => e.state === "open"), i = n.map((e) => {
		let n = vr(e), r = e.pull ? yr(e.pull) : e.isBase ? "<span class=\"gh-empty\">Baseline</span>" : Number(e.ahead) > 0 ? "<button class=\"ghost gh-pr\" data-branch=\"" + w(e.name) + "\" data-base=\"" + w(t.baseBranch) + "\">PR</button>" : "<span class=\"gh-empty\">kein PR</span>";
		return "<div class=\"gh-branch-row" + (e.isBase ? " is-base" : "") + "\"><div class=\"gh-branch-main\"><span class=\"gh-branch-mark\" aria-hidden=\"true\">" + (e.worktree ? "◉" : "⌁") + "</span><div><b title=\"" + w(e.name) + "\">" + w(e.name) + "</b><small title=\"" + w(e.lastCommit) + "\">" + fr(e.lastCommit) + "</small></div></div><div class=\"gh-branch-delta\"><span class=\"is-ahead\">+" + w(e.ahead) + "</span><span class=\"is-behind\">−" + w(e.behind) + "</span><small>" + w(e.changedFiles) + " Datei(en)</small></div><div class=\"gh-risk-cell\"><span class=\"gh-pill " + n.state + "\">" + w(n.label) + "</span>" + (Number(e.deletedFiles) > 0 ? "<small>" + w(e.deletedFiles) + " gelöscht</small>" : "") + "</div><div class=\"gh-row-action\">" + r + "</div></div>";
	}).join(""), a = r.length ? "<div class=\"gh-pull-list\"><div class=\"gh-kicker\">Offene Pull Requests</div>" + r.map((e) => "<a class=\"gh-pull-row\" href=\"" + w(e.htmlUrl) + "\" target=\"_blank\" rel=\"noopener\"><span>#" + w(e.number) + "</span><b title=\"" + w(e.title) + "\">" + w(e.title || "ohne Titel") + "</b><small>" + w(e.head) + " → " + w(e.base) + "</small><span class=\"gh-pull-open\" aria-hidden=\"true\">↗</span></a>").join("") + "</div>" : "", o = n.length === 1 ? "Branch" : "Branches", s = r.length === 1 ? "offener PR" : "offene PRs";
	e.innerHTML = "<div class=\"gh-section-head\"><div>" + ur("Branches & Pull Requests") + "<strong>" + w(n.length) + " " + o + " · " + w(r.length) + " " + s + "</strong></div>" + dr("max " + w(t.maxParallel || 3) + " parallel") + "</div><div class=\"gh-branch-table\" role=\"table\" aria-label=\"Branches\"><div class=\"gh-table-head\" role=\"row\"><span>Branch</span><span>Stand</span><span>Risiko</span><span>PR</span></div>" + (i || "<p class=\"gh-empty\">Keine Branches.</p>") + "</div>" + a;
}
var xr = {
	planned: "Geplant",
	approved: "Freigegeben",
	needs_review: "Prüfung nötig",
	needs_approval: "Force-Freigabe nötig",
	blocked: "Blockiert",
	running: "Läuft",
	complete: "Fertig",
	partial: "Teilweise",
	skipped: "Übersprungen"
};
function Sr(e) {
	return xr[e] || e || "Unbekannt";
}
function Cr(e) {
	return e === "approved" ? "is-ready" : e === "needs_review" || e === "planned" || e === "needs_approval" ? "is-warn" : e === "blocked" || e === "partial" ? "is-danger" : e === "complete" || e === "running" ? "is-live" : "is-muted";
}
function wr(e, t) {
	if (!e) return;
	let n = e.closest(".gh-repo")?.querySelector(".gh-run");
	if (!t) {
		e.innerHTML = "<p class=\"gh-empty\">Noch kein Plan. „Plan erstellen“ liest nur.</p>", n && (n.disabled = !0, n.textContent = "Prüfen & starten");
		return;
	}
	let r = (t.branches || []).some((e) => Number(e.risk_level) >= 4);
	if (n) {
		let e = [
			"complete",
			"partial",
			"blocked",
			"running"
		].includes(t.state);
		n.disabled = e || r, n.textContent = r ? "Blockiert" : e ? "Lauf beendet" : t.state === "approved" ? "Starten" : "Prüfen & starten", n.title = r ? "Stufe 4/5 blockiert. Das Team entscheidet." : "";
	}
	let i = Number(t.review?.level) >= 4 ? "Teamentscheidung nötig" : t.review?.approved ? "Modellprüfung freigegeben" : "Modellprüfung nicht freigegeben", a = t.review && t.review.reason ? "<div class=\"gh-review " + (t.review.approved ? "is-ready" : "is-danger") + "\"><span class=\"gh-review-mark\" aria-hidden=\"true\">" + (t.review.approved ? "✓" : "!") + "</span><div><b>" + w(i) + "</b><span>" + w(t.review.reason) + "</span></div></div>" : "<div class=\"gh-review is-warn\"><span class=\"gh-review-mark\" aria-hidden=\"true\">…</span><div><b>Modellprüfung steht aus</b><span>Der Plan ist noch nicht bewertet.</span></div></div>", o = (t.branches || []).map((e) => {
		let t = Number(e.risk_level) || 0;
		return "<div class=\"gh-plan-row\"><div class=\"gh-plan-branch\"><b title=\"" + w(e.branch) + "\">" + w(e.branch) + "</b><small>" + w(e.ahead) + " ahead · " + w(e.changed_files) + " Datei(en) · " + w(Sr(e.state)) + "</small></div><span class=\"gh-pill " + (lr[t] || "is-muted") + "\">Stufe " + w(t) + " · " + w(cr[t] || "?") + "</span>" + (e.pr_number ? "<span class=\"gh-pr-link\">PR #" + w(e.pr_number) + "</span>" : "") + "</div>";
	}).join("");
	e.innerHTML = "<div class=\"gh-plan-head\"><span class=\"gh-pill " + Cr(t.state) + "\">" + w(Sr(t.state)) + "</span><span>Basis " + w(t.baseBranch) + " · max " + w(t.maxParallel) + " parallel</span></div>" + a + "<div class=\"gh-plan-list\">" + o + "</div>" + (t.branches?.length ? "" : "<p class=\"gh-empty\">Keine remote Branches im Plan.</p>");
}
async function Tr(e) {
	let t = e?.querySelector(".gh-plan-out");
	if (t) try {
		let n = await N("/api/github/repos/" + encodeURIComponent(e.dataset.id) + "/integration/latest");
		n.run ? (e.dataset.runId = n.run.id, wr(t, n.run)) : wr(t, null);
	} catch (e) {
		wr(t, null), P(e, "Git-QA-Plan");
	}
}
async function Er(e) {
	let t = e?.querySelector(".gh-overview");
	if (t) {
		t.innerHTML = "<div class=\"gh-skeleton\" aria-label=\"Branches werden geladen\"><span></span><span></span><span></span></div>";
		try {
			br(t, await N("/api/github/repos/" + encodeURIComponent(e.dataset.id) + "/overview")), e.dataset.runId || await Tr(e);
		} catch (e) {
			t.innerHTML = "<p class=\"gh-empty\">Branch-Daten nicht lesbar.</p>", P(e, "GitHub-Übersicht");
		}
	}
}
async function Dr() {
	try {
		_r(await N("/api/github/status")), await Promise.all([...document.querySelectorAll(".gh-repo")].map((e) => Er(e)));
	} catch (e) {
		P(e, "GitHub-Status");
	}
}
async function Or() {
	let e = C("gh-available");
	if (e) {
		e.innerHTML = "<p class=\"gh-empty\">Repositories werden geladen …</p>";
		try {
			let t = await N("/api/github/repos");
			e.innerHTML = (t.repos || []).map((e) => "<div class=\"gh-available-row\"><div><b>" + w(e.fullName) + "</b><small>" + (e.private ? "privat" : "öffentlich") + " · " + w(e.defaultBranch) + "</small></div>" + (e.connected ? dr("verbunden", "is-live") : "<button class=\"ghost gh-connect-repo\" data-name=\"" + w(e.fullName) + "\">verbinden</button>") + "</div>").join("") || "<p class=\"gh-empty\">Keine Repositories sichtbar.</p>", t.truncated && (e.innerHTML += "<p class=\"gh-empty\">Liste bei 500 Repositories gekappt.</p>");
		} catch (t) {
			e.innerHTML = "", P(t, "Repository-Liste");
		}
	}
}
function kr(e, t, n, r) {
	e.querySelector(".gh-pr-compose")?.remove();
	let i = document.createElement("div");
	i.className = "gh-pr-compose", i.dataset.branch = t, i.dataset.base = n, i.innerHTML = "<div class=\"gh-pr-compose-head\"><b>Pull Request</b><span>" + w(t) + " → " + w(n) + "</span></div><input class=\"gh-pr-title\" value=\"Integration: " + w(t) + "\" aria-label=\"PR-Titel\"><div class=\"gh-pr-compose-actions\"><button class=\"primary gh-pr-save\">PR erstellen</button><button class=\"ghost gh-pr-cancel\">Abbrechen</button></div>";
	let a = r?.closest(".gh-branch-row") || e.querySelector(".gh-branch-table");
	a ? a.after(i) : e.append(i), i.querySelector(".gh-pr-title")?.focus();
}
async function Ar() {
	let e = C("gh-repos"), t = C("gh-available");
	e && t && (C("gh-connect").addEventListener("click", async () => {
		let e = window.open("", "_blank", "width=520,height=720");
		try {
			let t = await N("/api/github/oauth/start", {
				method: "POST",
				headers: sr,
				body: "{}"
			});
			e && (e.location = t.url), k("GitHub-Fenster geoeffnet; danach „aktualisieren“ druecken");
		} catch (t) {
			e && e.close(), P(t, "GitHub verbinden");
		}
	}), C("gh-import").addEventListener("click", async () => {
		try {
			k("gh verbunden als " + ((await N("/api/github/connect/gh", {
				method: "POST",
				headers: sr,
				body: "{}"
			})).login || "github")), await Dr(), await Or();
		} catch (e) {
			P(e, "gh verbinden");
		}
	}), C("gh-refresh").addEventListener("click", async () => {
		await Dr(), await Or();
	}), C("gh-logout").addEventListener("click", async () => {
		try {
			await N("/api/github/logout", {
				method: "POST",
				headers: sr,
				body: "{}"
			}), t && (t.innerHTML = ""), await Dr(), k("GitHub getrennt");
		} catch (e) {
			P(e, "GitHub trennen");
		}
	}), C("gh-discover")?.addEventListener("toggle", (e) => {
		e.target.open && Or();
	}), e.addEventListener("change", async (e) => {
		let t = e.target.closest(".gh-trust");
		if (!t) return;
		let n = t.closest(".gh-repo");
		try {
			await N("/api/github/repos/" + encodeURIComponent(n.dataset.id) + "/trust", {
				method: "POST",
				headers: sr,
				body: JSON.stringify({ trusted: t.checked })
			});
			let e = n.querySelector(".gh-trust-state");
			e && (e.textContent = t.checked ? "vertraut" : "read-only"), k(t.checked ? "Git-QA vertraut diesem Repository" : "Git-QA bleibt read-only");
		} catch (e) {
			t.checked = !t.checked, P(e, "Git-QA-Vertrauen");
		}
	}), e.addEventListener("click", async (e) => {
		let t = e.target.closest(".gh-repo");
		if (!t) return;
		let n = t.dataset.id;
		try {
			if (e.target.closest(".gh-add")) {
				let e = t.querySelector(".gh-branch")?.value.trim() || "", r = await N("/api/github/repos/" + encodeURIComponent(n) + "/worktrees", {
					method: "POST",
					headers: sr,
					body: JSON.stringify({ branch: e })
				}), i = t.querySelector(".gh-details");
				i && (i.open = !0), gr(t.querySelector(".gh-wt"), r.worktrees), k("Worktree: " + r.worktree.branch);
			} else if (e.target.closest(".gh-list")) {
				let e = await N("/api/github/repos/" + encodeURIComponent(n) + "/worktrees"), r = t.querySelector(".gh-details");
				r && (r.open = !0), gr(t.querySelector(".gh-wt"), e.worktrees);
			} else if (e.target.closest(".gh-sync")) {
				let r = e.target.closest(".gh-sync");
				r.disabled = !0, r.textContent = "Sync …";
				try {
					await N("/api/github/repos/" + encodeURIComponent(n) + "/sync", {
						method: "POST",
						headers: sr,
						body: "{}"
					}), await Er(t), k("Branches synchronisiert");
				} finally {
					r.disabled = !1, r.textContent = "Sync";
				}
			} else if (e.target.closest(".gh-overview-btn")) await Er(t);
			else if (e.target.closest(".gh-plan")) {
				let e = await N("/api/github/repos/" + encodeURIComponent(n) + "/integration/plan", {
					method: "POST",
					headers: sr,
					body: JSON.stringify({ maxParallel: 3 })
				});
				t.dataset.runId = e.run.id, wr(t.querySelector(".gh-plan-out"), e.run), t.querySelector(".gh-plan-out")?.scrollIntoView({
					block: "nearest",
					behavior: "smooth"
				}), k("QA-Plan erstellt");
			} else if (e.target.closest(".gh-run")) {
				let e = t.dataset.runId || "";
				if (!e) {
					k("Erst QA-Plan erstellen");
					return;
				}
				let n = await N("/api/github/integration/" + encodeURIComponent(e) + "/review", {
					method: "POST",
					headers: sr,
					body: "{}"
				});
				if (wr(t.querySelector(".gh-plan-out"), n.run), n.run.state !== "approved") {
					P(Error(n.run.review?.reason || "Modellprüfung nicht bestanden"), "Git-QA-Prüfung");
					return;
				}
				if (!window.confirm("Git-QA jetzt ausführen? Es werden nur neue Integrationsbranches gepusht, nie main geändert.")) return;
				let r = await N("/api/github/integration/" + encodeURIComponent(e) + "/start", {
					method: "POST",
					headers: sr,
					body: "{}"
				});
				wr(t.querySelector(".gh-plan-out"), r.run), await Er(t), k("Git-QA: " + Sr(r.run.state));
			} else if (e.target.closest(".gh-pr")) {
				let n = e.target.closest(".gh-pr");
				kr(t, n.dataset.branch || "", n.dataset.base || "", n);
			} else if (e.target.closest(".gh-pr-cancel")) e.target.closest(".gh-pr-compose")?.remove();
			else if (e.target.closest(".gh-pr-save")) {
				let r = e.target.closest(".gh-pr-compose"), i = r?.querySelector(".gh-pr-title")?.value.trim() || "";
				if (!i) {
					k("PR-Titel fehlt");
					return;
				}
				let a = await N("/api/github/repos/" + encodeURIComponent(n) + "/pulls", {
					method: "POST",
					headers: sr,
					body: JSON.stringify({
						head: r.dataset.branch,
						base: r.dataset.base,
						title: i,
						body: "Erstellt aus der Factory-Branch-Übersicht."
					})
				});
				r.remove(), k("PR #" + a.pull.number + " erstellt"), await Er(t);
			} else if (e.target.closest(".gh-remove")) {
				let r = e.target.closest(".gh-remove").dataset.path;
				await N("/api/github/repos/" + encodeURIComponent(n) + "/worktrees?path=" + encodeURIComponent(r), { method: "DELETE" });
				let i = await N("/api/github/repos/" + encodeURIComponent(n) + "/worktrees");
				gr(t.querySelector(".gh-wt"), i.worktrees), k("Worktree entfernt");
			}
		} catch (e) {
			P(e, "GitHub");
		}
	}), t.addEventListener("click", async (e) => {
		let t = e.target.closest(".gh-connect-repo");
		if (t) try {
			await N("/api/github/repos/connect", {
				method: "POST",
				headers: sr,
				body: JSON.stringify({ fullName: t.dataset.name })
			}), await Dr(), await Or(), k("Repository verbunden: " + t.dataset.name);
		} catch (e) {
			P(e, "Repository verbinden");
		}
	}), await Dr());
}
// factory/ui/config.js
var jr = "";
function Mr(e) {
	let t = Number(e);
	return Number.isFinite(t) ? t === 0 ? "$0" : "$" + (t < .01 ? t.toFixed(4) : t.toFixed(2)) : "?";
}
function Nr(e) {
	return e.free ? "free" : e.priceIn === null || e.priceIn === void 0 || e.priceOut === null || e.priceOut === void 0 ? "Preis n/a" : Mr(e.priceIn) + " / " + Mr(e.priceOut) + " · 1M";
}
function Pr(e) {
	let t = Number(e.weight);
	return Number.isFinite(t) ? t : 1;
}
async function Fr(e) {
	try {
		let t = await N("/api/config"), n = String(t.routeStrategy || "spread"), r = t.providers || [], i = r.find((n) => n.id === (e || t.provider?.id)) || r[0] || {}, a = i.models || [], o = (t.provider?.id === i.id ? t.model : i.defaultModel) || a[0]?.id || "", s = a.find((e) => e.id === o)?.contextWindow, c = i.id === t.provider?.id && t.provider?.baseUrl || i.baseUrl, l = [...new Set(i.keyEnv || [])], u = (i.keyEnv || []).find((e) => t.keys.some((t) => t.name === e && t.set)) || "", d = l.includes(jr) ? jr : u, f = "<option value=\"\"" + (d ? "" : " selected") + ">ohne Key (lokal)</option>" + l.map((e) => {
			let n = t.keys.find((t) => t.name === e) || {
				name: e,
				set: !1,
				count: 0
			};
			return "<option value=\"" + w(e) + "\"" + (e === d ? " selected" : "") + ">" + w(e) + " · " + (n.set ? w(n.source || "gesetzt") : "leer") + "</option>";
		}).join(""), p = (e, t) => {
			let n = Pr(e), r = e.stale === !0, i = r || n <= 0, a = or(n), o = t ? r ? "stale" : a.off ? "aus" : a.label : "—", s = e.contextWindow ? e.contextWindow + " ctx" : "ctx n/a";
			return "<div class=\"pool-row" + (t && i ? " is-off" : "") + "\" data-id=\"" + w(e.id) + "\" data-pool=\"" + (t ? "1" : "0") + "\"><span class=\"pool-main\"><b class=\"pool-id\" title=\"" + w(e.id) + "\">" + w(e.id) + "</b><span class=\"pool-meta\">" + w(Nr(e)) + " · " + w(s) + "</span></span><span class=\"pool-state" + (r ? " is-stale" : i ? " is-off" : "") + "\"" + (r ? " title=\"vom Provider nicht mehr gemeldet; + Pool mit Gewicht reaktiviert\"" : "") + ">" + w(o) + "</span><span class=\"pool-act\">" + (t ? "<input class=\"pool-weight\" data-model=\"" + w(e.id) + "\" type=\"number\" min=\"0\" max=\"10\" step=\"0.5\" value=\"" + w(String(n)) + "\" aria-label=\"Gewicht " + w(e.id) + "\"><button class=\"ghost pool-remove\" data-model=\"" + w(e.id) + "\" title=\"aus dem Pool nehmen\">×</button>" : "<button class=\"ghost pool-add\" data-model=\"" + w(e.id) + "\" title=\"in den Pool aufnehmen\">+ Pool</button>") + "</span></div>";
		}, m = (e, t, n) => n.length ? "<div class=\"cfg-pool-group\" data-section=\"" + e + "\" data-group=\"" + w(t) + "\"><div class=\"pool-group-label\">" + w(t) + " · " + n.length + "</div>" + n.map((t) => p(t, e === "pool")).join("") + "</div>" : "", h = (e, t, n) => {
			let r = n.filter((e) => e.free), i = n.filter((e) => !e.free);
			return "<section class=\"pool-section\" data-section=\"" + e + "\"><h3 class=\"pool-title\">" + w(t) + " <span>" + n.length + "</span></h3>" + (n.length ? m(e, "free", r) + m(e, "bezahlt / Preis unbekannt", i) : "<div class=\"meta\">nichts</div>") + "</section>";
		}, g = {
			models: a,
			filter: "",
			poolTotals: t.poolTotals || null
		}, _ = (e, t) => {
			if (!e) return "Pool gesamt: nicht lesbar";
			let n = "Pool gesamt: " + e.enabled + " / " + e.models + " Modelle routbar · " + e.providers + " Provider · " + e.free + " free";
			return e.models ? n + " · davon " + (e.activeProviderPool ?? 0) + " in " + (t || e.activeProvider || "diesem Provider") : n + " — kein Modell im Pool; geroutet wird nichts, bis ein Modell über + Pool aufgenommen ist.";
		}, v = (e) => ((e.providers || []).find((e) => e.id === i.id) || {}).models || [], y = (e) => {
			let t = g.filter.trim().toLowerCase();
			return !t || e.id.toLowerCase().includes(t) || Nr(e).toLowerCase().includes(t) || e.free && "free".includes(t);
		}, b = (e, t) => N(e, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				provider: i.id,
				...t
			})
		}), x = async (e, t) => {
			try {
				let n = await b("/api/config/models", e);
				return g.models = v(n), g.poolTotals = n.poolTotals || g.poolTotals, E(), k(t), !0;
			} catch (e) {
				return P(e, "Modell"), !1;
			}
		};
		function S() {
			document.querySelectorAll(".pool-weight").forEach((e) => {
				e.addEventListener("change", async () => {
					let t = e.getAttribute("data-model"), n = e.value.trim(), r = /^\d+(\.\d+)?$/.test(n) ? Number(n) : NaN;
					!Number.isFinite(r) || r < 0 || r > 10 ? (e.value = String(Pr(g.models.find((e) => e.id === t))), k("Gewicht unverändert (0–10): " + t)) : await x({
						model: t,
						weight: r
					}, "Gewicht gespeichert: " + t) || (e.value = String(Pr(g.models.find((e) => e.id === t))));
				});
			}), document.querySelectorAll(".pool-add").forEach((e) => {
				e.addEventListener("click", async () => {
					let t = e.getAttribute("data-model");
					await x({
						model: t,
						pool: !0
					}, "im Pool: " + t);
				});
			}), document.querySelectorAll(".pool-remove").forEach((e) => {
				e.addEventListener("click", async () => {
					let t = e.getAttribute("data-model");
					try {
						let e = await b("/api/config/models/remove", { model: t });
						g.models = v(e), g.poolTotals = e.poolTotals || g.poolTotals, E(), k("aus dem Pool: " + t);
					} catch (e) {
						P(e, "Entfernen");
					}
				});
			});
		}
		function T() {
			let e = C("cfg-model-list");
			e && (e.innerHTML = g.models.map((e) => {
				let t = [Nr(e), e.contextWindow ? e.contextWindow + " ctx" : ""].filter(Boolean).join(" · ");
				return "<option value=\"" + w(e.id) + "\">" + w(t) + "</option>";
			}).join(""));
		}
		function E() {
			let e = g.models.filter((e) => e.pool === !0), t = g.models.filter((e) => e.pool !== !0);
			C("cfg-pool-list").innerHTML = h("pool", "im Pool", e.filter(y)) + h("available", "verfügbar", t.filter(y));
			let n = g.models.filter((e) => e.free).length;
			C("cfg-pool-count").textContent = e.length + " im Pool · " + t.length + " verfügbar · " + n + " free";
			let r = C("cfg-pool-cross");
			r && (r.textContent = _(g.poolTotals, i.name)), T(), S();
		}
		C("drawer-title").textContent = "Modelle & Schlüssel", C("drawer-body").innerHTML = "<div class=\"kv\"><span>Provider</span><span>" + w(i.name || "—") + (i.free ? " · free" : "") + "</span><span>Modell</span><span>" + w(o) + "</span><span>Endpunkt</span><span>" + w(t.baseUrlHost) + "</span><span>Keys aktiv</span><span>" + w(String(t.effective)) + "</span><span>Overlay</span><span>" + w(t.envFile) + "</span></div><h2>Provider</h2><div class=\"cfgbox\"><select id=\"cfg-provider\" aria-label=\"Provider\">" + r.map((e) => "<option value=\"" + w(e.id) + "\"" + (e.id === i.id ? " selected" : "") + (e.retired ? " disabled" : "") + ">" + w(e.name) + (e.retired ? " · retired" : e.auth === "none" ? " · lokal" : e.available ? " · Key" : " · kein Key") + "</option>").join("") + "</select><input id=\"cfg-model\" list=\"cfg-model-list\" value=\"" + w(o) + "\" placeholder=\"Modell-ID\"><datalist id=\"cfg-model-list\"></datalist><input id=\"cfg-base\" value=\"" + w(c || "") + "\" placeholder=\"Base-URL (nur custom)\"" + (i.id === "custom" ? "" : " readonly") + "><div class=\"cfgrow\"><button class=\"primary\" id=\"cfg-provider-save\"" + (i.retired ? " disabled" : "") + ">aktivieren</button></div><div class=\"meta\">" + (i.retired ? "retired, nicht aktivierbar" : i.auth === "none" ? "lokal, kein Key nötig · Erreichbarkeit ungeprüft" : i.available ? "Key vorhanden" : "kein Key hinterlegt") + " · " + (i.free ? "free tier" : "kostenpflichtig") + " · " + w(String(s ?? i.contextWindow ?? "?")) + " ctx" + (i.source ? " · Quelle " + w(i.source) : "") + "</div><div class=\"meta\">" + w(i.notes || "") + "</div>" + (t.modelValid === !1 && i.id === t.provider?.id ? "<div class=\"meta\">Modell nicht im Pool; aktiv ist " + w(t.model) + "</div>" : "") + "</div><h2>Modell-Pool</h2><div class=\"cfgbox\"><div class=\"cfgrow\"><button class=\"primary\" id=\"cfg-models-fetch\"" + (i.retired ? " disabled" : "") + ">Modelle laden (live)</button><span class=\"meta\" id=\"cfg-pool-count\">" + w(String(a.length)) + " im Katalog</span></div><p class=\"meta\">Fetch fragt die echte <code>/models</code>-API ab und füllt nur „verfügbar“. In den Pool kommt ein Modell erst über <b>+ Pool</b>. Gewicht 0 pausiert, 1 ist neutral, 10 ist maximal <b>+0.27</b> Score — kein Faktor 10. Geroutet wird nur, was im Pool liegt und Gewicht &gt; 0 hat. Preise erscheinen, wenn der Provider sie liefert; free ist eine eigene Kategorie.</p><div class=\"cfgrow\"><label class=\"meta\" for=\"cfg-strategy\">Router</label><select id=\"cfg-strategy\" aria-label=\"Router-Strategie\"><option value=\"spread\"" + (n === "spread" ? " selected" : "") + ">spread — Pool aller Provider</option><option value=\"pinned\"" + (n === "pinned" ? " selected" : "") + ">pinned — FACTORY_MODEL im aktiven Provider</option></select></div><p class=\"meta\">spread verteilt auf den Pool aller Provider. pinned hält das Modell oben. Ein Job-Modell pinnt weiterhin.</p><p class=\"meta\" id=\"cfg-pool-cross\">" + w(_(g.poolTotals, i.name)) + "</p><div class=\"cfg-add\"><div class=\"pool-group-label\">Modell manuell hinzufügen</div><input id=\"cfg-new-model\" placeholder=\"Modell-ID (vendor/model oder model:free)\" autocomplete=\"off\"><input id=\"cfg-new-ctx\" type=\"number\" min=\"1\" placeholder=\"Kontextfenster (optional)\"><label class=\"meta\"><input id=\"cfg-new-free\" type=\"checkbox\"> free</label><div class=\"cfgrow\"><button class=\"ghost\" id=\"cfg-model-add\">hinzufügen</button></div></div><input id=\"cfg-model-filter\" placeholder=\"Pool filtern (ID, Preis, free)\" autocomplete=\"off\"><div id=\"cfg-pool-list\" class=\"pool-list\"></div></div>" + pr() + "<h2 id=\"model-keys\">Schlüssel</h2><p class=\"meta\">Schlüssel gehören zum Modellbestand: hier setzen, testen und entfernen. Der Strom zeigt nur Key-Ereignisse als Miniatur; die Vorschau liegt in der Routing-Bühne.</p><div class=\"hist\">" + t.keys.map((e) => "<div class=\"hist-row\"><b>" + w(e.name) + "</b><span>" + (e.set ? "gesetzt" : e.blocked ? "blockiert" : "leer") + "</span><span>" + w(e.source || "—") + "</span><span>" + w(String(e.count)) + "</span></div>").join("") + "</div><h2>Setzen</h2><div class=\"cfgbox\"><select id=\"cfg-name\" aria-label=\"Schlüsselname\">" + f + "</select><div id=\"cfg-key-list\" class=\"key-list\"></div><input id=\"cfg-value\" type=\"password\" autocomplete=\"off\" placeholder=\"Ein Key pro Feld\"><div class=\"cfgrow\"><button class=\"primary\" id=\"cfg-add\">+ ADD</button><button class=\"ghost\" id=\"cfg-test\">testen</button><button class=\"ghost\" id=\"cfg-del\">Slot leeren</button></div><div class=\"meta\" id=\"cfg-key-hint\"></div><pre id=\"cfg-out\" class=\"meta\"></pre></div><div class=\"meta\" style=\"margin-top:10px\">Chips zeigen die Overlay-Liste, nicht fremde Prozess-/Projektwerte. Test ist ein echter Aufruf: Modelle + 1 Completion-Token, Prompt zaehlt mit; bei Listen der erste Key. Das Feld wird direkt geprueft und nicht gespeichert. Werte werden nie angezeigt.</div>", C("drawer").classList.add("open"), C("drawer").setAttribute("aria-hidden", "false"), E();
		let D = C("cfg-out");
		C("cfg-provider").addEventListener("change", () => Fr(C("cfg-provider").value)), C("cfg-provider-save").addEventListener("click", async () => {
			let e = C("cfg-provider").value, t = C("cfg-model").value.trim(), n = C("cfg-base").value.trim();
			try {
				let r = await N("/api/config/provider", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({
						provider: e,
						model: t,
						baseUrl: e === "custom" ? n : ""
					})
				});
				k(r.blocked ? "Overlay geschrieben, aber Prozesswert aktiv: " + r.active : r.routable === !1 ? "Provider aktiv, Modell aber pausiert (Gewicht 0): " + r.active : "Provider aktiv: " + r.active), Fr(e);
			} catch (e) {
				P(e, "Provider");
			}
		}), C("cfg-strategy").addEventListener("change", async () => {
			let e = C("cfg-strategy").value;
			try {
				let t = await N("/api/config/strategy", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ strategy: e })
				});
				k(t.blocked ? "Overlay geschrieben, aber Prozesswert aktiv: " + t.strategy : "Router: " + t.strategy), Fr(i.id);
			} catch (e) {
				P(e, "Router-Strategie");
			}
		}), C("cfg-models-fetch").addEventListener("click", async () => {
			let e = C("cfg-models-fetch");
			e.disabled = !0, e.textContent = "lade /models …";
			try {
				let e = await b("/api/config/models/fetch");
				g.models = v(e), E();
				let t = e.fetched, n = t.stale ? ", " + t.stale + " stale" : "";
				k("Live: " + t.total + " gemeldet (" + t.added + " neu, " + t.updated + " aktualisiert" + n + ") · " + t.pool + " im Pool");
			} catch (e) {
				P(e, "Fetch");
			} finally {
				e.disabled = !1, e.textContent = "Modelle laden (live)";
			}
		}), C("cfg-model-add").addEventListener("click", async () => {
			let e = C("cfg-new-model").value.trim();
			if (!e) {
				k("Modell-ID fehlt");
				return;
			}
			let t = Number(C("cfg-new-ctx").value);
			await x({
				model: e,
				pool: !0,
				...Number.isFinite(t) && t > 0 ? { contextWindow: t } : {},
				free: C("cfg-new-free").checked
			}, "im Pool: " + e) && (C("cfg-new-model").value = "");
		}), C("cfg-model-filter").addEventListener("input", () => {
			g.filter = C("cfg-model-filter").value, E();
		});
		let O = () => {
			let e = C("cfg-name").value;
			jr = e;
			let n = (t.keys || []).find((t) => t.name === e) || {}, r = Number(n.overlayCount || 0), a = Math.min(10, Number(i.total || 0)), o = C("cfg-key-list"), s = [];
			for (let e = 0; e < r; e += 1) s.push("<span class=\"key-chip\">Key " + (e + 1) + "<button type=\"button\" data-key-remove=\"" + e + "\" title=\"Key " + (e + 1) + " aus dem Overlay entfernen\">×</button></span>");
			r || s.push("<span class=\"key-chip empty\">keine Overlay-Keys</span>"), o.innerHTML = s.join(""), o.querySelectorAll("[data-key-remove]").forEach((t) => {
				t.addEventListener("click", async () => {
					let n = Number(t.getAttribute("data-key-remove"));
					if (e) try {
						await N("/api/config/key/remove", {
							method: "POST",
							headers: { "Content-Type": "application/json" },
							body: JSON.stringify({
								name: e,
								index: n
							})
						}), jr = e, k("Key " + (n + 1) + " aus dem Overlay entfernt: " + e), Fr(i.id);
					} catch (e) {
						P(e, "Key entfernen");
					}
				});
			}), C("cfg-key-hint").textContent = a >= 10 ? "Maximal 10 Keys pro Provider (" + r + " in diesem Slot). Entferne zuerst einen Key." : r + " Overlay-Key(s) in diesem Slot · " + a + " / 10 pro Provider · ein Key pro Feld; gespeichert wird eine kommagetrennte Liste (z. B. fuenf Agnes-Keys in einem Slot).", C("cfg-add").disabled = a >= 10;
		};
		O(), C("cfg-name").addEventListener("change", O), C("cfg-add").addEventListener("click", async () => {
			let e = C("cfg-name").value;
			if (!e) {
				k("Kein Key-Name ausgewählt");
				return;
			}
			let t = C("cfg-value").value.trim();
			if (!t) k("Wert fehlt");
			else try {
				await N("/api/config/key/add", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({
						name: e,
						value: t
					})
				}), C("cfg-value").value = "", jr = e, k("hinzugefuegt: " + e), Fr(i.id);
			} catch (e) {
				P(e, "Key hinzufuegen");
			}
		}), C("cfg-test").addEventListener("click", async () => {
			let e = C("cfg-name").value;
			D.textContent = "teste " + e + " …";
			try {
				let t = C("cfg-value").value.trim(), n = {
					name: e,
					provider: i.id,
					model: C("cfg-model").value.trim()
				};
				t && (n.value = t);
				let r = await N("/api/config/test", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify(n)
				});
				D.textContent = "Verdikt: " + r.verdict + (r.source ? " (" + r.source + ")" : "") + "\n" + r.checks.map((e) => e.check + "  " + (e.status || "—") + "  " + e.ms + "ms  " + (e.ok ? "ok" : "FEHLER") + "  " + (e.detail || "")).join("\n");
			} catch (e) {
				D.textContent = "Test: " + e.message;
			}
		}), C("cfg-del").addEventListener("click", async () => {
			let e = C("cfg-name").value;
			if (!e) k("Kein Key-Name ausgewählt");
			else try {
				await N("/api/config/key/" + encodeURIComponent(e), { method: "DELETE" }), k("entfernt: " + e), Fr();
			} catch (e) {
				P(e, "Entfernen");
			}
		}), Ar();
	} catch (e) {
		P(e, "Konfiguration nicht lesbar");
	}
}
// factory/ui/progression.js
function Ir(e = null) {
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
function Lr(e = null) {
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
function Rr(e, t = [], n = null, r = [], i = Date.now()) {
	if (!e) return [];
	let a = 6800, o = /* @__PURE__ */ new Map(), s = (e) => {
		if (!e) return;
		let t = String(e.skillKey || e.skillName || "").trim();
		if (!t) return;
		let n = Lr(e.animationSpec);
		o.has(t) || o.set(t, {
			skillId: e.skillId || null,
			skillKey: e.skillKey || t,
			skillName: e.skillName || t,
			level: Number(e.level || 1),
			isSecretPower: !!e.isSecretPower,
			matchReason: e.matchReason || "",
			animationSpec: n,
			createdAt: e.createdAt || null
		});
	};
	for (let n of t || []) {
		if (String(n.jobKind || "work") === "skill_outjob" || !(n.agentId && n.agentId === e.id || !n.agentId && n.role === e.role)) continue;
		let t = n.state === "running" || n.state === "queued", r = n.finishedAt ? new Date(n.finishedAt).getTime() : 0, o = r > 0 && i - r < a;
		if (t || o) for (let e of n.activatedSkills || []) s(e);
	}
	for (let t of [...r || []].reverse()) {
		if (String(t?.type || "") !== "skill.activated") continue;
		let n = t.payload && typeof t.payload == "object" ? t.payload : t;
		if (!(n.agentId && n.agentId === e.id || !n.agentId && n.role === e.role)) continue;
		let r = t.t ? new Date(t.t).getTime() : i;
		Number.isFinite(r) && i - r < a && s(n);
	}
	for (let t of n?.recentActivations || []) {
		if (!(t.agentId && t.agentId === e.id || !t.agentId && t.role === e.role)) continue;
		let n = t.createdAt ? new Date(t.createdAt).getTime() : 0;
		n > 0 && i - n < a && s(t);
	}
	return [...o.values()].slice(0, 3);
}
function zr(e, t, n, r = 46) {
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
function Br(e = null, t = []) {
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
// factory/web/GithubPanel.jsx
function Vr({ store: e }) {
	let t = (0, _.useRef)(null);
	return (0, _.useEffect)(() => {
		let n = t.current;
		if (n) return n.innerHTML = pr({ heading: !1 }), Ar().catch((t) => {
			e.showToast?.("GitHub nicht lesbar: " + (t?.message || t));
		}), () => {
			n.innerHTML = "";
		};
	}, [e]), /* @__PURE__ */ (0, H.jsx)("div", {
		className: "l4-github",
		ref: t
	});
}
// factory/web/DrawerHost.jsx
function Hr({ spec: e, craftedBy: t }) {
	let n = Lr(e), r = zr(n.auraShape, 12, 12, 8.5);
	return /* @__PURE__ */ (0, H.jsxs)("div", {
		className: `skill-fx-preview preset-${n.preset}`,
		style: {
			"--fx-c1": n.primaryColor,
			"--fx-c2": n.secondaryColor,
			"--fx-dur": `${n.durationMs}ms`
		},
		children: [
			/* @__PURE__ */ (0, H.jsxs)("svg", {
				width: "16",
				height: "16",
				viewBox: "0 0 24 24",
				"aria-hidden": "true",
				style: { flex: "none" },
				children: [r ? /* @__PURE__ */ (0, H.jsx)("path", {
					d: r,
					fill: "none",
					stroke: n.primaryColor,
					strokeWidth: "2"
				}) : /* @__PURE__ */ (0, H.jsx)("circle", {
					cx: "12",
					cy: "12",
					r: "8",
					fill: "none",
					stroke: n.primaryColor,
					strokeWidth: "2"
				}), /* @__PURE__ */ (0, H.jsx)("circle", {
					cx: "12",
					cy: "12",
					r: "3",
					fill: n.secondaryColor
				})]
			}),
			/* @__PURE__ */ (0, H.jsxs)("span", { children: [
				n.label,
				" (",
				n.preset,
				")"
			] }),
			t === "outjob_model" ? /* @__PURE__ */ (0, H.jsx)("span", {
				className: "skill-outjob-tag",
				children: "Outjob"
			}) : null
		]
	});
}
function Ur({ role: e, owner: t, state: n }) {
	return /* @__PURE__ */ (0, H.jsxs)("div", {
		className: "dossier",
		children: [/* @__PURE__ */ (0, H.jsx)(zt, {
			role: e,
			size: 46
		}), /* @__PURE__ */ (0, H.jsxs)("div", { children: [/* @__PURE__ */ (0, H.jsx)("span", {
			className: "dossier-name",
			children: R(e)
		}), /* @__PURE__ */ (0, H.jsxs)("span", {
			className: "dossier-role",
			children: [
				e,
				t ? ` · ${t}` : "",
				n ? ` · ${n}` : ""
			]
		})] })]
	});
}
function Wr({ job: e, store: t }) {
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
		["Erstellt", Ee(e.createdAt)],
		["Beendet", Ee(e.finishedAt)],
		...e.error ? [["Fehler", e.error]] : [],
		["Contract", e.contractError ? `ungültig: ${e.contractError}` : e.contract ? "ok" : "—"],
		["Agent", e.agentId || "—"],
		...e.targetAgentKey ? [["Legacy-Ziel", e.targetAgentKey]] : [],
		["Gildenbindung", e.guildIdentityId || "nicht erfasst"],
		["Prompt-Version", e.promptVersionId || e.promptHash || "nicht erfasst"],
		["Session", e.sessionId || "—"],
		["Workspace", e.workspace || "— (Standard /project)"],
		["Key", e.key || "—"],
		["Kontext", `${e.contextBytes || 0} B von ${e.contextWindow || 0} tok`],
		["Thread", e.threadId || "—"]
	];
	return /* @__PURE__ */ (0, H.jsxs)(H.Fragment, { children: [
		/* @__PURE__ */ (0, H.jsx)(Ur, {
			role: e.role,
			owner: "",
			state: String(e.status || e.state)
		}),
		[
			"complete",
			"blocked",
			"failed",
			"cancelled"
		].includes(String(e.state || e.status)) ? /* @__PURE__ */ (0, H.jsx)("div", {
			className: "job-report-open-row",
			children: /* @__PURE__ */ (0, H.jsx)("button", {
				type: "button",
				className: "ghost job-report-open",
				id: "job-report-open",
				onClick: () => t.openJobReport?.(e.id)?.catch?.(() => {}),
				children: "Werkbericht öffnen"
			})
		}) : null,
		/* @__PURE__ */ (0, H.jsx)("div", {
			className: "kv",
			children: c.map(([e, t]) => /* @__PURE__ */ (0, H.jsxs)(_.Fragment, { children: [/* @__PURE__ */ (0, H.jsx)("span", { children: e }), /* @__PURE__ */ (0, H.jsx)("span", {
				className: e === "Fehler" ? "bad" : void 0,
				children: t
			})] }, e))
		}),
		a.length ? /* @__PURE__ */ (0, H.jsxs)(H.Fragment, { children: [/* @__PURE__ */ (0, H.jsx)("h2", { children: "⚡ Fähigkeit aktiviert (Skill-Injekt)" }), /* @__PURE__ */ (0, H.jsx)("div", {
			className: "job-activated-list",
			children: a.map((e, t) => {
				let n = Lr(e.animationSpec);
				return /* @__PURE__ */ (0, H.jsxs)("div", {
					className: "job-activated-card",
					style: {
						"--fx-c1": n.primaryColor,
						"--fx-c2": n.secondaryColor,
						"--fx-dur": `${n.durationMs}ms`
					},
					children: [
						/* @__PURE__ */ (0, H.jsxs)("div", {
							className: "job-activated-head",
							children: [/* @__PURE__ */ (0, H.jsxs)("b", { children: [
								"⚡ Fähigkeit aktiviert: ",
								e.skillName,
								" (Lv.",
								e.level || 1,
								")"
							] }), e.matchReason ? /* @__PURE__ */ (0, H.jsx)("span", {
								className: "job-activated-pill",
								children: e.matchReason
							}) : null]
						}),
						/* @__PURE__ */ (0, H.jsx)(Hr, {
							spec: n,
							craftedBy: e.isSecretPower ? "secret" : ""
						}),
						e.directive ? /* @__PURE__ */ (0, H.jsx)("div", {
							className: "skill-card-directive",
							children: e.directive
						}) : null
					]
				}, e.skillKey || e.skillName || t);
			})
		})] }) : null,
		o ? /* @__PURE__ */ (0, H.jsx)("div", {
			style: { margin: "6px 0 12px" },
			children: /* @__PURE__ */ (0, H.jsx)("button", {
				type: "button",
				className: "ghost",
				disabled: n,
				onClick: s,
				children: n ? "⚒ Skill-Outjob wird gestartet…" : "⚒ Skill-Outjob jetzt ausführen"
			})
		}) : null,
		/* @__PURE__ */ (0, H.jsx)("h2", { children: "Auftrag" }),
		/* @__PURE__ */ (0, H.jsx)("pre", { children: e.task || "" }),
		e.context ? /* @__PURE__ */ (0, H.jsxs)(H.Fragment, { children: [/* @__PURE__ */ (0, H.jsx)("h2", { children: "Kontext" }), /* @__PURE__ */ (0, H.jsx)("pre", { children: String(e.context).slice(0, 4e3) })] }) : null,
		/* @__PURE__ */ (0, H.jsx)("h2", { children: "Contract" }),
		/* @__PURE__ */ (0, H.jsx)("pre", { children: JSON.stringify(e.contract, null, 2) || "null" }),
		/* @__PURE__ */ (0, H.jsx)("h2", { children: "Ergebnis" }),
		/* @__PURE__ */ (0, H.jsx)("pre", { children: e.resultPreview || "(kein Ergebnis)" })
	] });
}
function Gr({ agent: e, skillPool: t, store: n }) {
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
	return /* @__PURE__ */ (0, H.jsxs)(H.Fragment, { children: [
		/* @__PURE__ */ (0, H.jsxs)("div", {
			className: "skill-section-head",
			children: [/* @__PURE__ */ (0, H.jsxs)("h2", { children: [
				"Skill-Pool (",
				c,
				" / ",
				s,
				" Slots voll)"
			] }), /* @__PURE__ */ (0, H.jsx)("button", {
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
		/* @__PURE__ */ (0, H.jsxs)("div", {
			className: "skill-telemetry-bar",
			"aria-label": "Arbeits-Telemetrie und Skill-Frequenz",
			children: [
				h ? /* @__PURE__ */ (0, H.jsxs)("div", {
					className: "skill-telem-cell",
					children: [/* @__PURE__ */ (0, H.jsx)("span", { children: "Bereich" }), /* @__PURE__ */ (0, H.jsx)("b", { children: h })]
				}) : null,
				/* @__PURE__ */ (0, H.jsxs)("div", {
					className: "skill-telem-cell",
					children: [/* @__PURE__ */ (0, H.jsx)("span", { children: "Median Q / E" }), /* @__PURE__ */ (0, H.jsxs)("b", { children: [
						Math.round((f.medianQuality ?? .5) * 100),
						"% / ",
						Math.round((f.medianEfficiency ?? .5) * 100),
						"%"
					] })]
				}),
				/* @__PURE__ */ (0, H.jsxs)("div", {
					className: "skill-telem-cell",
					children: [/* @__PURE__ */ (0, H.jsx)("span", { children: "Tendenz" }), /* @__PURE__ */ (0, H.jsxs)("b", {
						className: f.stagnating ? "is-warn" : f.trendState === "rising" ? "is-good" : "",
						children: [g, f.trackedRuns >= 2 ? ` (${f.trendDelta >= 0 ? "+" : ""}${Number(f.trendDelta || 0).toFixed(2)})` : ""]
					})]
				}),
				/* @__PURE__ */ (0, H.jsxs)("div", {
					className: "skill-telem-cell",
					children: [/* @__PURE__ */ (0, H.jsx)("span", { children: "Skill-Frequenz" }), /* @__PURE__ */ (0, H.jsxs)("b", {
						className: m > 1 ? "is-boost" : "",
						children: ["×", m.toFixed(2)]
					})]
				})
			]
		}),
		u.length ? /* @__PURE__ */ (0, H.jsxs)("div", {
			className: "skill-dir-row",
			"aria-label": "Bevorzugte Skill-Richtungen",
			children: [/* @__PURE__ */ (0, H.jsx)("span", {
				className: "skill-dir-kicker",
				children: "Stärken:"
			}), u.map((e) => /* @__PURE__ */ (0, H.jsxs)("span", {
				className: "skill-dir-badge",
				children: [
					e.icon,
					" ",
					e.label
				]
			}, e.id))]
		}) : null,
		/* @__PURE__ */ (0, H.jsx)("div", {
			className: "skill-grid",
			children: Array.from({ length: s }, (e, t) => {
				let n = l[t];
				if (!n) return /* @__PURE__ */ (0, H.jsxs)("div", {
					className: "skill-card is-empty",
					children: [/* @__PURE__ */ (0, H.jsxs)("div", {
						className: "skill-card-head",
						children: [/* @__PURE__ */ (0, H.jsx)("span", {
							className: "skill-card-icon",
							children: "+"
						}), /* @__PURE__ */ (0, H.jsxs)("b", { children: ["Leerer Slot ", t + 1] })]
					}), /* @__PURE__ */ (0, H.jsx)("div", {
						className: "meta",
						children: "Frei für den nächsten Lernimpuls"
					})]
				}, `empty-${t}`);
				let r = Math.max(4, Math.min(100, Number(n.progressPct || 0))), i = Lr(n.animationSpec), a = n.lastActivatedAt ? new Date(n.lastActivatedAt).getTime() : 0, o = a > 0 && Date.now() - a < 3e4, s = Array.isArray(n.triggers) ? n.triggers.slice(0, 4) : [];
				return /* @__PURE__ */ (0, H.jsxs)("div", {
					className: "skill-card" + (n.isSecretPower ? " is-secret" : "") + (o ? " is-activated" : ""),
					style: {
						"--fx-c1": i.primaryColor,
						"--fx-c2": i.secondaryColor,
						"--fx-dur": `${i.durationMs}ms`
					},
					children: [
						/* @__PURE__ */ (0, H.jsxs)("div", {
							className: "skill-card-head",
							children: [
								/* @__PURE__ */ (0, H.jsx)("span", {
									className: "skill-card-icon",
									children: n.icon || "◆"
								}),
								/* @__PURE__ */ (0, H.jsx)("b", {
									title: n.name,
									children: n.name
								}),
								n.isWorkstyle ? /* @__PURE__ */ (0, H.jsx)("span", {
									className: "skill-workstyle-tag",
									children: "Arbeitsweise"
								}) : null,
								/* @__PURE__ */ (0, H.jsxs)("span", {
									className: "skill-lvl-tag",
									children: ["Lv.", n.level]
								})
							]
						}),
						/* @__PURE__ */ (0, H.jsxs)("div", {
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
						/* @__PURE__ */ (0, H.jsx)(Hr, {
							spec: i,
							craftedBy: n.craftedBy
						}),
						s.length ? /* @__PURE__ */ (0, H.jsx)("div", {
							className: "skill-trigger-row",
							children: s.map((e) => /* @__PURE__ */ (0, H.jsx)("span", {
								className: "skill-trigger-pill",
								children: e
							}, e))
						}) : null,
						n.directive ? /* @__PURE__ */ (0, H.jsx)("div", {
							className: "skill-card-directive",
							children: n.directive
						}) : null,
						n.isSecretPower && n.fusedFrom?.length ? /* @__PURE__ */ (0, H.jsxs)("div", {
							className: "skill-secret-src",
							children: ["⚡ Bund: ", n.fusedFrom.join(" + ")]
						}) : null,
						/* @__PURE__ */ (0, H.jsx)("div", {
							className: "xp-bar skill-xp-bar",
							title: `${r}% bis Lv.${n.level + 1}`,
							children: /* @__PURE__ */ (0, H.jsx)("i", { style: { width: `${r}%` } })
						}),
						/* @__PURE__ */ (0, H.jsxs)("div", {
							className: "skill-card-foot",
							children: [/* @__PURE__ */ (0, H.jsxs)("span", { children: [
								n.xp,
								" / ",
								n.nextXp,
								" Skill-XP"
							] }), /* @__PURE__ */ (0, H.jsx)("span", { children: n.domainLabel || n.domain })]
						})
					]
				}, n.id || n.skillKey);
			})
		}),
		/* @__PURE__ */ (0, H.jsxs)("div", {
			className: "skill-fusion-box" + (t.fusionReady ? " is-ready" : ""),
			children: [/* @__PURE__ */ (0, H.jsxs)("div", {
				className: "skill-fusion-head",
				children: [/* @__PURE__ */ (0, H.jsx)("b", { children: "⚡ Secret Power Fusion" }), /* @__PURE__ */ (0, H.jsx)("span", {
					className: "meta",
					children: t.fusionReady ? "Redundanzen oder Synergien bereit" : d.length ? "Kompatible Skills können gebündelt werden" : "Mind. 2 verwandte Skills nötig"
				})]
			}), d.length ? d.slice(0, 3).map((e) => /* @__PURE__ */ (0, H.jsxs)("div", {
				className: "skill-fusion-row",
				children: [/* @__PURE__ */ (0, H.jsxs)("div", {
					className: "skill-fusion-info",
					children: [/* @__PURE__ */ (0, H.jsxs)("b", { children: [
						"⚡ ",
						e.targetName,
						" (Lv.",
						e.resultingLevel,
						")"
					] }), /* @__PURE__ */ (0, H.jsxs)("div", {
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
				}), /* @__PURE__ */ (0, H.jsx)("button", {
					type: "button",
					className: "primary skill-fuse-btn",
					disabled: !!r,
					onClick: () => v(e),
					children: r === e.id ? "Fusioniert…" : "Fusionieren"
				})]
			}, e.id)) : /* @__PURE__ */ (0, H.jsx)("div", {
				className: "meta",
				children: "Noch keine passenden Skill-Paare im Pool."
			})]
		}),
		p.length ? /* @__PURE__ */ (0, H.jsxs)("div", {
			className: "skill-combo-box",
			children: [/* @__PURE__ */ (0, H.jsxs)("div", {
				className: "skill-fusion-head",
				children: [/* @__PURE__ */ (0, H.jsx)("b", { children: "◈ Min-Max Skill-Kombinationen" }), /* @__PURE__ */ (0, H.jsx)("span", {
					className: "meta",
					children: "Gewichtet nach Qualität & Effizienz"
				})]
			}), p.slice(0, 4).map((e) => /* @__PURE__ */ (0, H.jsxs)("div", {
				className: "skill-combo-row",
				children: [
					/* @__PURE__ */ (0, H.jsx)("b", { children: Array.isArray(e.skillNames) && e.skillNames.length ? e.skillNames.join(" + ") : e.comboKey }),
					/* @__PURE__ */ (0, H.jsxs)("span", { children: [
						e.samples,
						"× · Q ",
						Math.round((e.avgQuality ?? .5) * 100),
						"% / E ",
						Math.round((e.avgEfficiency ?? .5) * 100),
						"%"
					] }),
					/* @__PURE__ */ (0, H.jsxs)("span", {
						className: "skill-combo-weight",
						children: ["Gewicht ×", Number(e.comboWeight ?? 1).toFixed(2)]
					})
				]
			}, e.comboKey))]
		}) : null
	] });
}
function Kr({ payload: e, jobs: t, store: n }) {
	let { agent: r, history: i, progData: a } = e, o = a?.profile || null, s = o?.skillPool || null, c = a?.calibration || {}, l = o?.stats || {}, u = o?.receiptSummary || {}, d = Array.isArray(o?.history) ? o.history.slice(0, 25) : [], f = o ? o.nextThreshold !== null && o.nextThreshold !== void 0 ? Math.max(2, Math.min(100, Number(o.progressPct || 0))) : 100 : 0, p = o ? o.nextThreshold !== null && o.nextThreshold !== void 0 ? `${ke(o.xp)} / ${ke(o.nextThreshold)} XP (${o.progressPct}%)` : `${ke(o.xp)} XP (Maximalstufe)` : "", m = [
		["Rolle", r.role],
		["Owner", r.owner],
		["Status", r.state],
		["Instanz", r.id],
		["Seit", Ee(r.createdAt)],
		["Ruhe seit", Ee(r.retiredAt)],
		["Aufträge", String(r.jobs || 0)],
		["Tokens", ke(r.tokens || 0)]
	];
	return /* @__PURE__ */ (0, H.jsxs)(H.Fragment, { children: [
		/* @__PURE__ */ (0, H.jsx)(Ur, {
			role: r.role,
			owner: r.owner,
			state: r.state
		}),
		/* @__PURE__ */ (0, H.jsx)("div", {
			className: "kv",
			children: m.map(([e, t]) => /* @__PURE__ */ (0, H.jsxs)(_.Fragment, { children: [/* @__PURE__ */ (0, H.jsx)("span", { children: e }), /* @__PURE__ */ (0, H.jsx)("span", { children: t })] }, e))
		}),
		/* @__PURE__ */ (0, H.jsx)(Gr, {
			agent: r,
			skillPool: s,
			store: n
		}),
		/* @__PURE__ */ (0, H.jsx)("h2", { children: "Progression & Erfahrung" }),
		o ? /* @__PURE__ */ (0, H.jsxs)(H.Fragment, { children: [
			/* @__PURE__ */ (0, H.jsxs)("div", {
				className: "kv",
				children: [
					/* @__PURE__ */ (0, H.jsx)("span", { children: "Rang" }),
					/* @__PURE__ */ (0, H.jsxs)("span", { children: [
						"Stufe ",
						o.level,
						" / 4"
					] }),
					/* @__PURE__ */ (0, H.jsx)("span", { children: "XP" }),
					/* @__PURE__ */ (0, H.jsx)("span", { children: p }),
					/* @__PURE__ */ (0, H.jsx)("span", { children: "Leistungsbilanz" }),
					/* @__PURE__ */ (0, H.jsxs)("span", { children: [
						l.cleanJobs || 0,
						" sauber · ",
						l.warnJobs || 0,
						" mit Nacharbeit (-XP) · ",
						l.failedExperiences || 0,
						" Fehler"
					] }),
					/* @__PURE__ */ (0, H.jsx)("span", { children: "Muster-Bias" }),
					/* @__PURE__ */ (0, H.jsxs)("span", { children: [
						Number(o.activeBiasScore || 0).toFixed(1),
						" (",
						(o.biases || []).filter((e) => e.streak > 0).length,
						" aktiv)"
					] }),
					/* @__PURE__ */ (0, H.jsx)("span", { children: "Belegketten" }),
					/* @__PURE__ */ (0, H.jsxs)("span", { children: [
						u.fullChains || 0,
						" vollständig · ",
						u.pingsAnswered || 0,
						" beantwortet"
					] }),
					/* @__PURE__ */ (0, H.jsx)("span", { children: "Delegation & Stufen" }),
					/* @__PURE__ */ (0, H.jsxs)("span", { children: [
						l.delegations || 0,
						" Delegationen · ",
						l.missionStages || 0,
						" Mission-Stufen"
					] }),
					/* @__PURE__ */ (0, H.jsx)("span", { children: "Schwellen" }),
					/* @__PURE__ */ (0, H.jsxs)("span", { children: [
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
			/* @__PURE__ */ (0, H.jsx)("div", {
				className: "xp-bar",
				title: `${f}% im aktuellen Rang`,
				children: /* @__PURE__ */ (0, H.jsx)("i", { style: { width: `${f}%` } })
			}),
			/* @__PURE__ */ (0, H.jsx)("h2", { children: "Fehlermuster & Bias" }),
			Array.isArray(o.biases) && o.biases.length ? /* @__PURE__ */ (0, H.jsx)("div", {
				className: "bias-list",
				children: o.biases.map((e) => /* @__PURE__ */ (0, H.jsxs)("div", {
					className: "bias-card" + (e.streak > 0 ? " is-hot" : ""),
					children: [
						/* @__PURE__ */ (0, H.jsxs)("div", {
							className: "bias-card-head",
							children: [/* @__PURE__ */ (0, H.jsx)("b", { children: e.patternLabel }), /* @__PURE__ */ (0, H.jsxs)("span", {
								className: "bias-score",
								children: [
									"Bias ",
									Number(e.biasScore || 0).toFixed(1),
									" · ",
									e.streak > 0 ? `Serie ×${e.streak}` : "Gemeistert"
								]
							})]
						}),
						/* @__PURE__ */ (0, H.jsxs)("div", {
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
						e.lastDialogue ? /* @__PURE__ */ (0, H.jsx)("div", {
							className: "bias-directive",
							children: e.lastDialogue
						}) : null
					]
				}, e.patternKey))
			}) : /* @__PURE__ */ (0, H.jsx)("div", {
				className: "meta",
				style: { marginBottom: "12px" },
				children: "Keine aktiven Fehlermuster-Biases verzeichnet."
			}),
			/* @__PURE__ */ (0, H.jsx)("h2", { children: "Meilensteine" }),
			o.milestones?.length ? /* @__PURE__ */ (0, H.jsx)("div", {
				className: "milestone-list",
				children: o.milestones.map((e) => /* @__PURE__ */ (0, H.jsx)("span", {
					className: "milestone-pill",
					children: e.label
				}, e.id || e.label))
			}) : /* @__PURE__ */ (0, H.jsx)("div", {
				className: "meta",
				style: { marginBottom: "12px" },
				children: "Noch keine Meilensteine abgeschlossen."
			}),
			/* @__PURE__ */ (0, H.jsx)("h2", { children: "Warum hat dieser Agent XP erhalten?" }),
			/* @__PURE__ */ (0, H.jsx)("div", {
				className: "meta",
				style: { marginBottom: "6px" },
				children: "Bewertet werden nur Modellergebnisse & Arbeitsweise (+XP / Bonus-XP; -XP bei Nacharbeit/Wiederholungsfehlern). Daemon-Abbrüche & RPM-Limits bleiben 0 XP neutral."
			}),
			d.length ? /* @__PURE__ */ (0, H.jsx)("div", {
				className: "hist",
				children: d.map((e, t) => {
					let n = Number(e.xpDelta || 0);
					return /* @__PURE__ */ (0, H.jsxs)("div", {
						className: "hist-row prog-row",
						children: [
							/* @__PURE__ */ (0, H.jsx)("b", {
								title: e.sourceKey || "",
								children: e.reason
							}),
							/* @__PURE__ */ (0, H.jsx)("span", {
								className: n > 0 ? "xp-pos" : n < 0 ? "xp-neg" : "xp-zero",
								children: n > 0 ? `+${n} XP` : n < 0 ? `${n} XP` : "0 XP · Historie"
							}),
							/* @__PURE__ */ (0, H.jsxs)("span", { children: [e.eventId ? `#${e.eventId}` : "DB", e.refId ? ` · ${String(e.refId).slice(-8)}` : ""] }),
							/* @__PURE__ */ (0, H.jsx)("span", { children: Ee(e.createdAt) })
						]
					}, e.sourceKey || e.id || t);
				})
			}) : /* @__PURE__ */ (0, H.jsx)("div", {
				className: "meta",
				children: "Noch keine terminalen Ereignisse verbucht."
			})
		] }) : /* @__PURE__ */ (0, H.jsx)("div", {
			className: "meta",
			style: { marginBottom: "12px" },
			children: "Noch keine Progressionsdaten erfasst."
		}),
		/* @__PURE__ */ (0, H.jsx)("h2", { children: "Übergaben" }),
		/* @__PURE__ */ (0, H.jsxs)("div", {
			className: "meta",
			style: { marginBottom: "4px" },
			children: [
				"main → ",
				r.role,
				" · letzte Aufträge"
			]
		}),
		/* @__PURE__ */ (0, H.jsx)("div", {
			className: "hist",
			children: t.filter((e) => e.agentId === r.id).slice(0, 6).map((e) => /* @__PURE__ */ (0, H.jsxs)("div", {
				className: "hist-row",
				children: [
					/* @__PURE__ */ (0, H.jsx)("b", {
						title: e.task || "",
						children: (e.task || "").slice(0, 22) || "—"
					}),
					/* @__PURE__ */ (0, H.jsx)("span", { children: e.status || e.state }),
					/* @__PURE__ */ (0, H.jsxs)("span", { children: [ke(e.tokens || 0), " tok"] }),
					/* @__PURE__ */ (0, H.jsxs)("span", { children: [
						Math.round((e.contextWindow || 0) / 1024),
						"k · ",
						Math.round((e.contextBytes || 0) / 1024),
						"k ctx"
					] })
				]
			}, e.id))
		}),
		/* @__PURE__ */ (0, H.jsx)("h2", { children: "Owner-History" }),
		/* @__PURE__ */ (0, H.jsx)("div", {
			className: "hist",
			children: i.map((e) => /* @__PURE__ */ (0, H.jsxs)("div", {
				className: "hist-row",
				children: [
					/* @__PURE__ */ (0, H.jsx)("b", { children: e.owner }),
					/* @__PURE__ */ (0, H.jsx)("span", { children: Ee(e.createdAt) }),
					/* @__PURE__ */ (0, H.jsx)("span", { children: e.retiredAt ? `bis ${Ee(e.retiredAt)}` : "aktiv" }),
					/* @__PURE__ */ (0, H.jsxs)("span", { children: [e.jobs || 0, " jobs"] })
				]
			}, e.id))
		}),
		/* @__PURE__ */ (0, H.jsx)("h2", { children: "Instanz" }),
		/* @__PURE__ */ (0, H.jsx)("pre", { children: r.id })
	] });
}
function qr({ store: e, thread: t }) {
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
	}, c = R(t.author) && R(t.author) !== t.author ? `${R(t.author)} (${t.author})` : t.author || "main", l = Object.entries(t.receipts || {});
	return /* @__PURE__ */ (0, H.jsxs)(H.Fragment, { children: [
		/* @__PURE__ */ (0, H.jsxs)("div", {
			className: "dossier-thread-head",
			children: [
				/* @__PURE__ */ (0, H.jsx)(zt, {
					role: t.author,
					size: 36
				}),
				/* @__PURE__ */ (0, H.jsxs)("div", {
					className: "dossier-thread-meta",
					children: [/* @__PURE__ */ (0, H.jsx)("h2", { children: t.title }), /* @__PURE__ */ (0, H.jsxs)("div", {
						className: "meta",
						children: [
							c,
							" · ",
							Ee(t.createdAt),
							" ·",
							" ",
							/* @__PURE__ */ (0, H.jsx)("span", {
								className: `thread-tag ${t.status === "closed" ? "ergebnis" : "frage"}`,
								children: t.status === "closed" ? "ergebnis" : "offen"
							})
						]
					})]
				}),
				t.status !== "closed" && e?.closeThread ? /* @__PURE__ */ (0, H.jsx)("button", {
					type: "button",
					className: "ghost",
					disabled: i,
					onClick: s,
					children: i ? "schließt…" : "als Ergebnis schließen"
				}) : null
			]
		}),
		/* @__PURE__ */ (0, H.jsx)("div", {
			className: "dossier-thread-comments",
			children: (t.comments || []).length ? (t.comments || []).map((e, t) => /* @__PURE__ */ (0, H.jsxs)("div", {
				className: "comment dossier-comment-card",
				children: [/* @__PURE__ */ (0, H.jsx)(zt, {
					role: e.author,
					size: 22
				}), /* @__PURE__ */ (0, H.jsxs)("div", {
					className: "txt",
					children: [/* @__PURE__ */ (0, H.jsxs)("div", {
						className: "dossier-comment-head",
						children: [/* @__PURE__ */ (0, H.jsx)("b", { children: R(e.author) || e.author }), e.createdAt ? /* @__PURE__ */ (0, H.jsx)("span", {
							className: "meta",
							children: Ee(e.createdAt)
						}) : null]
					}), /* @__PURE__ */ (0, H.jsx)("div", { children: e.body })]
				})]
			}, e.id || t)) : /* @__PURE__ */ (0, H.jsx)("div", {
				className: "meta",
				children: "Noch keine Antworten in diesem Thread."
			})
		}),
		l.length ? /* @__PURE__ */ (0, H.jsxs)(H.Fragment, { children: [/* @__PURE__ */ (0, H.jsx)("h2", {
			style: { marginTop: "14px" },
			children: "Zustellung & Belege"
		}), /* @__PURE__ */ (0, H.jsx)("div", {
			className: "hist",
			children: l.map(([e, t]) => /* @__PURE__ */ (0, H.jsxs)("div", {
				className: "hist-row",
				children: [
					/* @__PURE__ */ (0, H.jsx)("b", { children: R(e) || e }),
					/* @__PURE__ */ (0, H.jsx)("span", { children: t.fetchedAt ? "abgerufen" : "zugestellt" }),
					/* @__PURE__ */ (0, H.jsx)("span", { children: t.seenAt ? "gelesen" : "—" }),
					/* @__PURE__ */ (0, H.jsx)("span", { children: t.answeredAt ? "geantwortet" : "—" })
				]
			}, e))
		})] }) : null,
		/* @__PURE__ */ (0, H.jsx)("h2", {
			style: { marginTop: "14px" },
			children: "Antwort als Leitstand"
		}),
		/* @__PURE__ */ (0, H.jsx)("textarea", {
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
		/* @__PURE__ */ (0, H.jsx)("div", {
			style: {
				marginTop: "8px",
				display: "flex",
				gap: "8px",
				alignItems: "center"
			},
			children: /* @__PURE__ */ (0, H.jsx)("button", {
				className: "primary",
				id: "reply-send",
				type: "button",
				onClick: o,
				children: "senden"
			})
		})
	] });
}
function Jr({ store: e, stageBridge: t }) {
	let n = V(e, (e) => e.perfSnap) || t?.getPerfSnap?.() || {}, r = t?.getLayerTelemetry?.() || {}, i = {
		...n,
		...r
	}, a = i.hw || {}, o = {
		full: "Voll (volle Effekte)",
		spar: "Spar (reduzierte Dichte)",
		not: "Not (minimal / Ereignisimpuls)",
		"reduced-motion": "Reduced-Motion (statisch)"
	}[i.tier] || i.tier || "full", s = i.webglActive ? `aktiv${i.gpuMs !== null && i.gpuMs !== void 0 ? ` · ${i.gpuMs} ms` : ""}` : `Fallback SVG/CSS${i.webglFallbackReason ? ` (${i.webglFallbackReason})` : ""}`, c = i.canvasActive ? `aktiv · ${i.canvasParticles || 0} Partikel` : "Fallback SVG-Kanten";
	return /* @__PURE__ */ (0, H.jsxs)(H.Fragment, { children: [
		/* @__PURE__ */ (0, H.jsxs)("div", {
			className: "kv",
			children: [
				/* @__PURE__ */ (0, H.jsx)("span", { children: "Aktives Profil" }),
				/* @__PURE__ */ (0, H.jsx)("span", { children: o }),
				/* @__PURE__ */ (0, H.jsx)("span", { children: "Modus" }),
				/* @__PURE__ */ (0, H.jsx)("span", { children: i.mode || "auto" }),
				/* @__PURE__ */ (0, H.jsx)("span", { children: "FPS" }),
				/* @__PURE__ */ (0, H.jsx)("span", { children: i.fps !== null && i.fps !== void 0 ? String(i.fps) : "wird gemessen / n/a" }),
				/* @__PURE__ */ (0, H.jsx)("span", { children: "CPU / RAM" }),
				/* @__PURE__ */ (0, H.jsx)("span", { children: `${a.cores || "?"} Kerne · ${a.memoryGb ? `${a.memoryGb} GB` : "RAM n/a"}` }),
				/* @__PURE__ */ (0, H.jsx)("span", { children: "Long Tasks" }),
				/* @__PURE__ */ (0, H.jsx)("span", { children: `${i.longTasks || 0} (${i.longTaskMs || 0} ms)` }),
				/* @__PURE__ */ (0, H.jsx)("span", { children: "JS-Heap" }),
				/* @__PURE__ */ (0, H.jsx)("span", { children: i.heapUsedMb !== null && i.heapUsedMb !== void 0 ? `${i.heapUsedMb} MB` : "n/a" }),
				/* @__PURE__ */ (0, H.jsx)("span", { children: "L1 WebGL" }),
				/* @__PURE__ */ (0, H.jsx)("span", { children: s }),
				/* @__PURE__ */ (0, H.jsx)("span", { children: "L2 Canvas" }),
				/* @__PURE__ */ (0, H.jsx)("span", { children: c }),
				/* @__PURE__ */ (0, H.jsx)("span", { children: "L3 SVG Diff" }),
				/* @__PURE__ */ (0, H.jsx)("span", { children: `${i.l3DomReused || 0} wiederverwendet · ${i.l3DomRecreated || 0} aktualisiert` }),
				/* @__PURE__ */ (0, H.jsx)("span", { children: "Reduced-Motion" }),
				/* @__PURE__ */ (0, H.jsx)("span", { children: a.reducedMotion ? "aktiv" : "aus" }),
				/* @__PURE__ */ (0, H.jsx)("span", { children: "Sichtbarkeit" }),
				/* @__PURE__ */ (0, H.jsx)("span", { children: i.hidden ? "pausiert (Tab verborgen)" : "sichtbar" }),
				/* @__PURE__ */ (0, H.jsx)("span", { children: "Aktive Effekte" }),
				/* @__PURE__ */ (0, H.jsx)("span", { children: `${i.activeFx || 0} aktiv · ${i.droppedFx || 0} uebersprungen` })
			]
		}),
		/* @__PURE__ */ (0, H.jsx)("h2", { children: "Profilsteuerung" }),
		/* @__PURE__ */ (0, H.jsx)("div", {
			className: "cfgbox",
			children: /* @__PURE__ */ (0, H.jsx)("div", {
				className: "cfgrow",
				children: [
					"auto",
					"full",
					"spar",
					"not"
				].map((e) => /* @__PURE__ */ (0, H.jsx)("button", {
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
function Yr({ store: e, status: t }) {
	let n = Array.isArray(t?.jobs) ? t.jobs : [], r = new Map(n.map((e) => [e.id, e])), i = Dt(n), a = (e) => {
		if (e.error) return String(e.error);
		if (e.state === "waiting") {
			let t = e.parentId ? r.get(e.parentId) : null;
			return t ? `wartet auf Kind-Auftraege (${t.role})` : "wartet auf Kind-Auftraege";
		}
		return e.cancelRequested ? "Abbruch angefordert" : e.exit !== null && e.exit !== void 0 && Number(e.exit) !== 0 ? `Exit ${e.exit}` : "—";
	};
	return /* @__PURE__ */ (0, H.jsxs)(H.Fragment, { children: [/* @__PURE__ */ (0, H.jsxs)("div", {
		className: "kv",
		children: [/* @__PURE__ */ (0, H.jsx)("span", { children: "Phasen" }), /* @__PURE__ */ (0, H.jsx)("span", { children: `eingereiht ${i.queued} · läuft ${i.running} · wartet ${i.waiting} · prüfung ${i.verifying} · fertig ${i.terminal}` })]
	}), n.length ? /* @__PURE__ */ (0, H.jsx)("div", {
		className: "jobtable-wrap",
		children: /* @__PURE__ */ (0, H.jsxs)("table", {
			className: "jobtable",
			children: [/* @__PURE__ */ (0, H.jsx)("thead", { children: /* @__PURE__ */ (0, H.jsxs)("tr", { children: [
				/* @__PURE__ */ (0, H.jsx)("th", { children: "Rolle / ID" }),
				/* @__PURE__ */ (0, H.jsx)("th", { children: "Phase" }),
				/* @__PURE__ */ (0, H.jsx)("th", { children: "Delegation" }),
				/* @__PURE__ */ (0, H.jsx)("th", { children: "Wartegrund" }),
				/* @__PURE__ */ (0, H.jsx)("th", { children: "Dauer" }),
				/* @__PURE__ */ (0, H.jsx)("th", { children: "Tokens" })
			] }) }), /* @__PURE__ */ (0, H.jsx)("tbody", { children: n.map((t) => {
				let n = Et(t), i = t.parentId ? r.get(t.parentId) : null, o = t.parentId ? i ? `${i.role} (${String(t.parentId).slice(-6)})` : String(t.parentId).slice(-6) : "—", s = Number(t.tokens || 0), c = Number(t.completion || 0);
				return /* @__PURE__ */ (0, H.jsxs)("tr", {
					"data-job": t.id,
					style: { cursor: "pointer" },
					onClick: () => e.openJobDossier(t.id),
					children: [
						/* @__PURE__ */ (0, H.jsx)("td", { children: /* @__PURE__ */ (0, H.jsxs)("span", {
							className: "who",
							children: [/* @__PURE__ */ (0, H.jsx)(zt, {
								role: t.role,
								size: 18
							}), /* @__PURE__ */ (0, H.jsxs)("span", { children: [
								/* @__PURE__ */ (0, H.jsx)("b", { children: t.role }),
								/* @__PURE__ */ (0, H.jsx)("br", {}),
								/* @__PURE__ */ (0, H.jsx)("span", {
									className: "meta",
									children: String(t.id).slice(-10)
								})
							] })]
						}) }),
						/* @__PURE__ */ (0, H.jsx)("td", { children: /* @__PURE__ */ (0, H.jsx)("span", {
							className: `badge ${n.outcome}`,
							children: n.label
						}) }),
						/* @__PURE__ */ (0, H.jsx)("td", {
							className: "meta",
							children: o
						}),
						/* @__PURE__ */ (0, H.jsx)("td", {
							className: "meta",
							children: a(t)
						}),
						/* @__PURE__ */ (0, H.jsx)("td", {
							className: "meta",
							children: je(t)
						}),
						/* @__PURE__ */ (0, H.jsxs)("td", {
							className: "meta",
							children: [
								ke(s + c),
								" (",
								ke(s),
								"/",
								ke(c),
								")"
							]
						})
					]
				}, t.id);
			}) })]
		})
	}) : /* @__PURE__ */ (0, H.jsx)("div", {
		className: "meta",
		children: "Keine Vorgänge erfasst."
	})] });
}
function Xr({ store: e, stageBridge: t }) {
	let n = V(e, e.selectors.drawer), r = V(e, (e) => e.status?.jobs || []), i = V(e, (e) => e.status), a = (0, _.useRef)(null), o = (0, _.useRef)(null), s = (0, _.useRef)(null), c = (0, _.useRef)(null), l = (0, _.useRef)(!1);
	return (0, _.useEffect)(() => {
		if (n.open && n.kind === "config") {
			let e = new AbortController();
			return Fr(n.payload?.focusProvider || null, { signal: e.signal }), () => {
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
	}, [n.open, n.returnToId]), (0, _.useEffect)(() => {
		if (!n.open) return;
		let e = a.current;
		if (!e) return;
		let t = (t) => {
			if (t.key !== "Tab") return;
			let n = [...e.querySelectorAll("button, [href], input, select, textarea, [tabindex]:not([tabindex=\"-1\"])")].filter((e) => !e.disabled && e.offsetParent !== null);
			if (!n.length) {
				t.preventDefault();
				return;
			}
			let r = n[0], i = n[n.length - 1], a = document.activeElement;
			e.contains(a) ? t.shiftKey && a === r ? (t.preventDefault(), i.focus()) : !t.shiftKey && a === i && (t.preventDefault(), r.focus()) : (t.preventDefault(), r.focus());
		};
		return document.addEventListener("keydown", t), () => document.removeEventListener("keydown", t);
	}, [n.open]), /* @__PURE__ */ (0, H.jsxs)("aside", {
		ref: a,
		className: "drawer" + (n.open ? " open" : ""),
		id: "drawer",
		"data-kind": n.open && n.kind || void 0,
		role: n.open ? "dialog" : void 0,
		"aria-modal": n.open ? "true" : void 0,
		"aria-hidden": n.open ? "false" : "true",
		"aria-label": n.title || "Akte",
		children: [/* @__PURE__ */ (0, H.jsxs)("header", { children: [/* @__PURE__ */ (0, H.jsx)("h2", {
			id: "drawer-title",
			children: n.title || "Akte"
		}), /* @__PURE__ */ (0, H.jsx)("button", {
			ref: s,
			className: "ghost",
			id: "drawer-close",
			type: "button",
			onClick: () => {
				document.activeElement && a.current?.contains(document.activeElement) && document.activeElement.blur(), e.closeDrawer();
			},
			children: "esc"
		})] }), /* @__PURE__ */ (0, H.jsxs)("div", {
			className: "body",
			id: "drawer-body",
			ref: o,
			children: [
				n.open && n.kind === "job" && n.payload ? /* @__PURE__ */ (0, H.jsx)(Wr, {
					job: n.payload,
					store: e
				}) : null,
				n.open && n.kind === "agent" && n.payload ? /* @__PURE__ */ (0, H.jsx)(Kr, {
					payload: n.payload,
					jobs: r,
					store: e
				}) : null,
				n.open && n.kind === "thread" && n.payload ? /* @__PURE__ */ (0, H.jsx)(qr, {
					store: e,
					thread: n.payload
				}) : null,
				n.open && n.kind === "history" && Array.isArray(n.payload) ? n.payload.length ? /* @__PURE__ */ (0, H.jsx)("div", {
					className: "hist",
					children: n.payload.map((t) => /* @__PURE__ */ (0, H.jsxs)("div", {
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
							/* @__PURE__ */ (0, H.jsx)("b", { children: t.role }),
							/* @__PURE__ */ (0, H.jsx)("span", { children: t.owner }),
							/* @__PURE__ */ (0, H.jsxs)("span", { children: [
								Ee(t.createdAt),
								" – ",
								Ee(t.retiredAt)
							] }),
							/* @__PURE__ */ (0, H.jsxs)("span", { children: [t.jobs || 0, " jobs"] })
						]
					}, t.id))
				}) : /* @__PURE__ */ (0, H.jsx)("div", {
					className: "meta",
					children: "Noch kein Agent im Ruhestand."
				}) : null,
				n.open && n.kind === "perf" ? /* @__PURE__ */ (0, H.jsx)(Jr, {
					store: e,
					stageBridge: t
				}) : null,
				n.open && n.kind === "github" ? /* @__PURE__ */ (0, H.jsx)(Vr, { store: e }) : null,
				n.open && n.kind === "jobtable" ? /* @__PURE__ */ (0, H.jsx)(Yr, {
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
function Zr(e) {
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
function Qr({ store: e }) {
	let t = V(e, e.selectors.release), n = (0, _.useRef)(null), r = (0, _.useRef)(null), i = (0, _.useRef)(!1), [a, o] = (0, _.useState)(""), s = t.current;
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
	return /* @__PURE__ */ (0, H.jsx)("div", {
		className: "release-overlay" + (t.open ? " open" : ""),
		id: "release-modal",
		"aria-hidden": t.open ? "false" : "true",
		role: "dialog",
		"aria-modal": "true",
		"aria-labelledby": "release-title",
		onClick: (t) => {
			t.target.id === "release-modal" && e.closeReleaseModal();
		},
		children: /* @__PURE__ */ (0, H.jsxs)("div", {
			className: "release-window",
			children: [/* @__PURE__ */ (0, H.jsxs)("header", { children: [/* @__PURE__ */ (0, H.jsxs)("div", { children: [/* @__PURE__ */ (0, H.jsx)("span", {
				className: "label",
				children: "Release-Gate"
			}), /* @__PURE__ */ (0, H.jsx)("h2", {
				id: "release-title",
				children: s ? `Freigabe · ${Zr(s.state)}` : "Freigabe"
			})] }), /* @__PURE__ */ (0, H.jsx)("button", {
				ref: n,
				className: "ghost",
				type: "button",
				id: "release-close",
				onClick: () => e.closeReleaseModal(),
				children: "später"
			})] }), /* @__PURE__ */ (0, H.jsxs)("div", {
				className: "release-body",
				children: [
					/* @__PURE__ */ (0, H.jsx)("div", {
						className: "release-queue",
						id: "release-queue",
						children: t.queueError ? /* @__PURE__ */ (0, H.jsxs)("div", {
							className: "meta",
							children: [
								"Freigaben nicht lesbar — Stand unbekannt (",
								t.queueError,
								"). Neuer Versuch beim naechsten Poll."
							]
						}) : t.queue.map((t) => /* @__PURE__ */ (0, H.jsx)("button", {
							type: "button",
							"data-release-id": t.id,
							className: s?.id === t.id ? "active" : void 0,
							onClick: () => e.openReleaseById(t.id, { returnToId: "release-open" }),
							children: `${t.scopeType || "?"} · ${Zr(t.state)} · ${String(t.evidence || t.id).slice(0, 52)}`
						}, t.id))
					}),
					/* @__PURE__ */ (0, H.jsx)("div", {
						className: "release-meta",
						id: "release-meta",
						children: l
					}),
					/* @__PURE__ */ (0, H.jsx)("div", {
						className: "release-evidence",
						id: "release-evidence",
						children: s?.evidence || "Keine Destill-Evidenz."
					}),
					/* @__PURE__ */ (0, H.jsxs)("div", {
						className: "release-controls",
						children: [/* @__PURE__ */ (0, H.jsxs)("label", {
							className: "label",
							children: ["Ton", /* @__PURE__ */ (0, H.jsxs)("select", {
								id: "release-tone",
								"aria-label": "Destill-Ton",
								value: s?.tone || "sachlich",
								onChange: (t) => e.setReleaseTone(t.target.value).catch((t) => e.showToast("Ton nicht gespeichert: " + t.message)),
								children: [
									/* @__PURE__ */ (0, H.jsx)("option", {
										value: "sachlich",
										children: "sachlich"
									}),
									/* @__PURE__ */ (0, H.jsx)("option", {
										value: "knapp",
										children: "knapp"
									}),
									/* @__PURE__ */ (0, H.jsx)("option", {
										value: "sarkastisch",
										children: "sarkastisch"
									})
								]
							})]
						}), /* @__PURE__ */ (0, H.jsxs)("label", {
							className: "label",
							children: ["Modus", /* @__PURE__ */ (0, H.jsxs)("select", {
								id: "release-mode",
								"aria-label": "Release-Modus",
								value: t.config?.mode ?? "",
								onChange: (t) => e.setReleaseMode(t.target.value).catch((t) => e.showToast("Modus nicht gespeichert: " + t.message)),
								children: [
									t.config?.mode === "" ? /* @__PURE__ */ (0, H.jsx)("option", {
										value: "",
										children: "Modus unbekannt (nicht lesbar)"
									}) : null,
									/* @__PURE__ */ (0, H.jsx)("option", {
										value: "manual",
										children: "manuell"
									}),
									/* @__PURE__ */ (0, H.jsx)("option", {
										value: "autonomous",
										children: "autonom (Push, PR bleibt Pflicht)"
									})
								]
							})]
						})]
					}),
					/* @__PURE__ */ (0, H.jsx)("div", {
						className: "release-diffstat",
						id: "release-diffstat",
						children: s ? `${s.diffStat || "Keine Diffstatistik"}${s.diffTruncated ? " · Diff gekuerzt: Commit blockiert, bitte Aenderungen aufteilen" : ""}${s.error ? ` · ${s.error}` : ""}` : "—"
					}),
					/* @__PURE__ */ (0, H.jsx)("pre", {
						className: "release-diff",
						id: "release-diff",
						children: s ? s.diff || "(kein Diff — Arbeitsbaum sauber oder bereits gepusht)" : "Diff wird geladen…"
					}),
					/* @__PURE__ */ (0, H.jsx)("label", {
						className: "release-commit-label",
						htmlFor: "release-commit",
						children: "Commit-Nachricht (nur bei ungepushtem Arbeitsstand)"
					}),
					/* @__PURE__ */ (0, H.jsx)("input", {
						id: "release-commit",
						maxLength: 180,
						placeholder: "Eine Zeile; der Body wird aus Evidenz und Diff erzeugt",
						value: a,
						onChange: (e) => o(e.target.value)
					}),
					/* @__PURE__ */ (0, H.jsx)("div", {
						className: "release-status" + (t.statusBad ? " bad" : ""),
						id: "release-status",
						role: "status",
						children: t.status
					}),
					/* @__PURE__ */ (0, H.jsx)("div", {
						className: "release-actions",
						id: "release-actions",
						children: s?.state === "ready" ? /* @__PURE__ */ (0, H.jsxs)(H.Fragment, { children: [
							/* @__PURE__ */ (0, H.jsx)("button", {
								className: "primary",
								type: "button",
								disabled: t.busy,
								"data-rel-action": "push",
								onClick: () => u("push"),
								children: "Push"
							}),
							/* @__PURE__ */ (0, H.jsx)("button", {
								type: "button",
								disabled: t.busy || !c,
								title: c ? void 0 : `Arbeitsbranch fehlt: PR braucht einen Branch ungleich ${s.base || "main"}`,
								"data-rel-action": "pr",
								onClick: () => u("pr"),
								children: "Push + PR"
							}),
							/* @__PURE__ */ (0, H.jsx)("button", {
								type: "button",
								disabled: t.busy || !c,
								"data-rel-action": "merge",
								onClick: () => u("merge"),
								children: "Push + PR + Merge"
							})
						] }) : s?.state === "awaiting_pr" ? /* @__PURE__ */ (0, H.jsxs)(H.Fragment, { children: [/* @__PURE__ */ (0, H.jsx)("button", {
							className: "primary",
							type: "button",
							disabled: t.busy,
							"data-rel-action": "pr",
							onClick: () => u("pr"),
							children: "PR erstellen · abschließen"
						}), /* @__PURE__ */ (0, H.jsx)("button", {
							type: "button",
							disabled: t.busy,
							"data-rel-action": "merge",
							onClick: () => u("merge"),
							children: "PR + Merge"
						})] }) : s?.state === "blocked" || s?.state === "failed" ? /* @__PURE__ */ (0, H.jsxs)(H.Fragment, { children: [
							/* @__PURE__ */ (0, H.jsx)("button", {
								className: "primary",
								type: "button",
								disabled: t.busy,
								"data-rel-action": "refresh",
								onClick: () => u("refresh"),
								children: "Stand neu einlesen"
							}),
							/* @__PURE__ */ (0, H.jsx)("button", {
								type: "button",
								disabled: t.busy,
								"data-rel-action": "retry",
								onClick: () => u("retry"),
								children: "Erneut versuchen"
							}),
							/* @__PURE__ */ (0, H.jsx)("button", {
								type: "button",
								"data-rel-action": "close",
								onClick: () => u("close"),
								children: "schließen"
							})
						] }) : /* @__PURE__ */ (0, H.jsx)("button", {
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
// factory/ui/l4-selectors.js
function $r(e) {
	if (!e) return "Bühne";
	try {
		return mt(e)?.name || e;
	} catch {
		return e;
	}
}
function ei(e) {
	let t = 0, n = String(e || "");
	for (let e = 0; e < n.length; e += 1) t = (t << 5) - t + n.charCodeAt(e) | 0;
	return Math.abs(t).toString(36);
}
function ti(e, t = 110) {
	let n = String(e || "").replace(/\s+/g, " ").trim();
	return n.length > t ? n.slice(0, t - 1).trimEnd() + "…" : n;
}
var ni = 18e4, ri = 2e3, ii = 4e3, ai = 12e3;
function oi(e) {
	let t = ri + 60 * Array.from(String(e ?? "")).length;
	return Math.min(ai, Math.max(ii, t));
}
function si(e) {
	let t = 0x811c9dc5;
	for (let n of String(e ?? "")) t ^= n.codePointAt(0), t = Math.imul(t, 16777619) >>> 0;
	return t;
}
function ci(e) {
	return e ? String(e.key || e.identityKey || e.id || e.name || e.role || "") : "";
}
function li(e) {
	let t = ci(e) || "buehne", n = si(t) % 360;
	return Object.freeze({
		key: t,
		hue: n,
		accent: `hsl(${n} 68% 62%)`,
		strip: `hsl(${n} 55% 26%)`,
		paper: `hsl(${n} 40% 93%)`,
		ink: `hsl(${n} 45% 14%)`
	});
}
var ui = /* @__PURE__ */ new Set([
	"board.comment",
	"board.post",
	"board.answered",
	"job.delegated"
]);
function di(e) {
	for (let t of [
		"body",
		"text",
		"content",
		"summary",
		"stage",
		"task",
		"status"
	]) {
		let n = e?.[t];
		if (typeof n == "string" && n.trim()) return n.trim();
	}
	return "";
}
function fi(e, t, n) {
	let r = [...Array.isArray(e?.team) ? e.team : [], ...Array.isArray(e?.identities) ? e.identities : []], i = String(t || "").toLowerCase(), a = String(n || "").toLowerCase();
	return r.find((e) => i && String(e?.role || "").toLowerCase() === i) || r.find((e) => a && String(e?.name || "").toLowerCase() === a) || null;
}
function pi(e) {
	return String(e.role || e.name || "");
}
function mi(e, t) {
	for (let n = 1; n <= e.length; n += 1) {
		let r = e[(t + n) % e.length];
		if (pi(r) && pi(r) !== pi(e[t])) return r;
	}
	return null;
}
function hi(e) {
	let t = [], n = Array.isArray(e?.threads) ? e.threads : [];
	for (let e of n) (Array.isArray(e?.comments) ? e.comments : []).forEach((n, r) => {
		let i = di(n);
		if (!i) return;
		let a = Date.parse(n?.at || n?.createdAt || e?.updatedAt || "");
		t.push({
			key: "board:" + (e?.id || "") + ":" + (n?.id || r) + ":" + ei(i),
			role: String(n?.author || n?.role || ""),
			to: String(e?.role || ""),
			text: i,
			at: Number.isFinite(a) ? a : null
		});
	});
	return t;
}
function gi(e) {
	let t = [];
	for (let n of e || []) {
		let e = String(n?.type || "");
		if (!ui.has(e)) continue;
		let r = n?.data || n?.payload || n || {}, i = di(r);
		if (!i) continue;
		let a = Date.parse(n?.t || r?.at || "");
		t.push({
			key: "event:" + (n?.id ?? ei(e + "|" + i)),
			role: String(r?.role || r?.author || n?.role || ""),
			to: String(r?.to || ""),
			text: i,
			at: Number.isFinite(a) ? a : null
		});
	}
	return t;
}
function _i(e) {
	let t = [];
	for (let n of e?.team || []) {
		let e = di({
			status: n?.latest?.status,
			stage: n?.latest?.stage || n?.stage
		});
		e && t.push({
			key: "guild:" + (n.id || n.key || "") + ":" + ei(e),
			role: String(n.role || ""),
			to: "",
			text: e,
			at: null
		});
	}
	return t;
}
function vi(e) {
	let t = [];
	for (let n of e || []) {
		let e = di({ stage: n?.latest?.stage || n?.stageText || n?.stage });
		e && t.push({
			key: "fallback:" + (n.id || n.role || "") + ":" + ei(e),
			role: String(n.role || ""),
			to: "",
			text: e,
			at: null
		});
	}
	return t;
}
function yi(e, t, n, r) {
	let i = String(e.role || ""), a = mt(i), o = fi(r, i, e.name), s = mi(t, n), c = s ? fi(r, s.role, s.name) : null, l = s?.role || (e.to && e.to !== i ? e.to : ""), u = l ? fi(r, l)?.name || mt(l).name || l : "", d = o?.name || a.name || e.name || "Bühne";
	return {
		id: "line:" + ei(i + "|" + e.text),
		at: e.at,
		role: i,
		speaker: d,
		castName: a.name || d,
		castAccent: a.accent || "",
		identityKey: ci(o) || i || d,
		roleLabel: o?.roleLabel || "",
		level: Number(o?.level) || 0,
		model: o?.model || "",
		provider: o?.provider || "",
		color: li(o || { role: i || d }),
		text: e.text,
		toRole: l,
		toName: u,
		repliesTo: c?.name || "",
		durationMs: oi(e.text)
	};
}
function bi({ board: e = null, recentEvents: t = [], guild: n = null, fallback: r = [], idleDialog: i = null, now: a = Date.now() } = {}) {
	let o = hi(e);
	o.push(...gi(t)), o.length || o.push(..._i(n)), o.length || o.push(...vi(r)), !o.length && i?.text && o.push({
		key: "idle:" + (i.key || ei(i.text)),
		role: "",
		name: i.speaker,
		to: "",
		text: String(i.text),
		at: null
	});
	let s = [], c = /* @__PURE__ */ new Set();
	for (let e of o) {
		if (e.at && a - e.at > 18e4) continue;
		let t = e.role + "|" + e.text;
		c.has(t) || (c.add(t), s.push(e));
	}
	if (!s.length) return [];
	s.every((e) => e.at) && s.sort((e, t) => e.at - t.at);
	let l = [];
	for (let e of s) {
		let t = l[l.length - 1], n = t?.[t.length - 1], r = e.at && n?.at ? e.at - n.at : null;
		!t || r === null || r > 9e4 ? l.push([e]) : t.push(e);
	}
	let u = [];
	for (let e of l) {
		let t = e.slice(-6);
		t.forEach((e, r) => {
			let i = yi(e, t, r, n);
			u.some((e) => e.id === i.id) || u.push(i);
		});
	}
	return u;
}
function xi(e, t = []) {
	let n = [], r = Array.isArray(e?.threads) ? e.threads : [];
	for (let e of r) {
		let t = Array.isArray(e?.comments) ? e.comments : [], r = t.at(-1), i = r?.body || r?.text || r?.content || "";
		if (!i) continue;
		let a = r?.author || r?.role || "", o = e?.role && e.role !== a ? e.role : "Bühne";
		n.push({
			key: "board:" + (e.id || "") + ":" + t.length + ":" + ei(i),
			from: $r(a),
			to: $r(o),
			text: ti(i),
			kind: "note"
		});
	}
	for (let e of t || []) String(e?.type || "") === "job.delegated" && n.push({
		key: "delegated:" + (e.id || ei(e.role + (e.task || ""))),
		from: "Orchestrator",
		to: $r(e.role),
		text: ti("Delegation: " + (e.task || e.summary || "Auftrag"), 90),
		kind: "order"
	});
	return n;
}
function Si(e, t) {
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
// factory/web/LevelPopup.jsx
var Ci = 4600;
function wi({ store: e }) {
	let t = V(e, (e) => e.progression), n = (0, _.useRef)(/* @__PURE__ */ new Map()), r = (0, _.useRef)(/* @__PURE__ */ new Set()), [i, a] = (0, _.useState)([]);
	return (0, _.useEffect)(() => {
		let { levels: e, raised: i } = Si(n.current, t);
		if (n.current = e, !i.length) return;
		let o = i.map((e) => ({
			...e,
			id: e.role + ":" + e.level + ":" + Date.now()
		}));
		a((e) => [...e, ...o].slice(-5));
		for (let e of o) {
			let t = setTimeout(() => {
				r.current.delete(t), a((t) => t.filter((t) => t.id !== e.id));
			}, Ci);
			r.current.add(t);
		}
	}, [t]), (0, _.useEffect)(() => () => {
		for (let e of r.current) clearTimeout(e);
		r.current.clear();
	}, []), /* @__PURE__ */ (0, H.jsx)("div", {
		className: "l4-level-popups",
		"aria-live": "polite",
		children: i.map((e) => {
			let t = mt(e.role);
			return /* @__PURE__ */ (0, H.jsxs)("div", {
				className: "l4-level-popup",
				children: [/* @__PURE__ */ (0, H.jsx)("span", {
					className: "l4-lp-glyph",
					"aria-hidden": "true",
					children: t?.glyph || "◆"
				}), /* @__PURE__ */ (0, H.jsxs)("span", {
					className: "l4-lp-copy",
					children: [/* @__PURE__ */ (0, H.jsx)("b", { children: t?.name || e.role }), /* @__PURE__ */ (0, H.jsxs)("span", { children: ["Level ", e.level] })]
				})]
			}, e.id);
		})
	});
}
// factory/web/JobReportPopup.jsx
function Ti({ accent: e = "#dcff4a", layout: t = "notiz" }) {
	return /* @__PURE__ */ (0, H.jsxs)("svg", {
		className: "jr-illustration",
		viewBox: "0 0 360 150",
		role: "img",
		"aria-label": t === "revue" ? "Eine Werkstatt mit rotem Prüflicht und einem Riss im Boden" : t === "uhrwerk" ? "Ein Messblatt mit Uhrwerk, Lineatur und Messmarken" : "Die Werkstatt mit Schornsteinen, Funken und einer stillen Maschine",
		children: [
			/* @__PURE__ */ (0, H.jsxs)("defs", { children: [/* @__PURE__ */ (0, H.jsxs)("linearGradient", {
				id: "jr-sky",
				x1: "0",
				y1: "0",
				x2: "0",
				y2: "1",
				children: [/* @__PURE__ */ (0, H.jsx)("stop", {
					offset: "0",
					stopColor: t === "revue" ? "#56222a" : "#6e4428",
					stopOpacity: "0.65"
				}), /* @__PURE__ */ (0, H.jsx)("stop", {
					offset: "1",
					stopColor: "#160e09",
					stopOpacity: "0.05"
				})]
			}), /* @__PURE__ */ (0, H.jsxs)("linearGradient", {
				id: "jr-glow",
				x1: "0",
				y1: "1",
				x2: "0",
				y2: "0",
				children: [/* @__PURE__ */ (0, H.jsx)("stop", {
					offset: "0",
					stopColor: e,
					stopOpacity: "0.8"
				}), /* @__PURE__ */ (0, H.jsx)("stop", {
					offset: "1",
					stopColor: e,
					stopOpacity: "0"
				})]
			})] }),
			/* @__PURE__ */ (0, H.jsx)("rect", {
				width: "360",
				height: "150",
				fill: "url(#jr-sky)"
			}),
			/* @__PURE__ */ (0, H.jsx)("circle", {
				cx: "304",
				cy: "34",
				r: "18",
				fill: e,
				opacity: "0.13"
			}),
			/* @__PURE__ */ (0, H.jsx)("path", {
				d: "M0 122h360v28H0z",
				fill: "#120c08",
				opacity: "0.92"
			}),
			/* @__PURE__ */ (0, H.jsx)("path", {
				d: "M26 122V86h34v36M68 122V72h48v50M126 122V93h52v29M188 122V60h62v62M258 122V82h38v40M304 122V97h34v25",
				fill: "#25170f",
				stroke: "#4c3322",
				strokeWidth: "1.5"
			}),
			/* @__PURE__ */ (0, H.jsx)("path", {
				d: "M34 86V78h18v8M76 72V64h32v8M198 60V51h42v9M266 82V74h22v8",
				fill: "#5a3a24",
				opacity: "0.85"
			}),
			/* @__PURE__ */ (0, H.jsx)("path", {
				d: "M46 78c-8-15 8-17 3-28m13 28c9-14-4-20 3-31m229 40c-7-12 7-16 3-25",
				fill: "none",
				stroke: "#bdb09c",
				strokeWidth: "3",
				strokeLinecap: "round",
				opacity: "0.28"
			}),
			/* @__PURE__ */ (0, H.jsxs)("g", {
				fill: e,
				children: [
					/* @__PURE__ */ (0, H.jsx)("circle", {
						cx: "151",
						cy: "108",
						r: "2.2",
						opacity: "0.8"
					}),
					/* @__PURE__ */ (0, H.jsx)("circle", {
						cx: "167",
						cy: "118",
						r: "1.5",
						opacity: "0.6"
					}),
					/* @__PURE__ */ (0, H.jsx)("circle", {
						cx: "179",
						cy: "103",
						r: "1.8",
						opacity: "0.7"
					}),
					/* @__PURE__ */ (0, H.jsx)("circle", {
						cx: "143",
						cy: "121",
						r: "1.2",
						opacity: "0.5"
					})
				]
			}),
			/* @__PURE__ */ (0, H.jsxs)("g", {
				stroke: "#4c3322",
				strokeWidth: "1",
				children: [/* @__PURE__ */ (0, H.jsx)("path", {
					d: "M94 105h18v17H94zM129 105h18v17h-18zM285 105h18v17h-18z",
					fill: "#1a110b"
				}), /* @__PURE__ */ (0, H.jsx)("path", {
					d: "M98 105V97h10v8M133 105V97h10v8M289 105V97h10v8",
					fill: "#1a110b"
				})]
			}),
			t === "pruefblatt" ? /* @__PURE__ */ (0, H.jsxs)("g", {
				stroke: e,
				strokeWidth: "2",
				fill: "none",
				opacity: "0.55",
				children: [
					/* @__PURE__ */ (0, H.jsx)("circle", {
						cx: "52",
						cy: "38",
						r: "9"
					}),
					/* @__PURE__ */ (0, H.jsx)("path", { d: "M47 38l4 4 7-9" }),
					/* @__PURE__ */ (0, H.jsx)("circle", {
						cx: "90",
						cy: "38",
						r: "9"
					}),
					/* @__PURE__ */ (0, H.jsx)("path", { d: "M85 38l4 4 7-9" })
				]
			}) : null,
			t === "revue" ? /* @__PURE__ */ (0, H.jsx)("path", {
				d: "M176 122l18-38 9 12 13-20 15 46",
				stroke: "#ff6a78",
				strokeWidth: "2",
				fill: "none",
				opacity: "0.7"
			}) : null,
			/* @__PURE__ */ (0, H.jsx)("path", {
				d: "M0 123h360",
				stroke: e,
				strokeWidth: "1",
				opacity: "0.35"
			}),
			/* @__PURE__ */ (0, H.jsx)("rect", {
				x: "0",
				y: "123",
				width: "360",
				height: "2",
				fill: "url(#jr-glow)",
				opacity: "0.5"
			})
		]
	});
}
function Ei({ section: e }) {
	return /* @__PURE__ */ (0, H.jsxs)("section", {
		className: "jr-section",
		children: [
			/* @__PURE__ */ (0, H.jsx)("h3", { children: e.title }),
			e.body ? /* @__PURE__ */ (0, H.jsx)("p", {
				className: e.id === "verlauf" ? "jr-digest" : void 0,
				children: e.body
			}) : null,
			Array.isArray(e.facts) && e.facts.length ? /* @__PURE__ */ (0, H.jsx)("dl", {
				className: "jr-facts",
				children: e.facts.map((e) => /* @__PURE__ */ (0, H.jsxs)(_.Fragment, { children: [/* @__PURE__ */ (0, H.jsx)("dt", { children: e.label }), /* @__PURE__ */ (0, H.jsx)("dd", { children: e.value })] }, e.label))
			}) : null,
			Array.isArray(e.bullets) && e.bullets.length ? /* @__PURE__ */ (0, H.jsx)("ul", {
				className: "jr-bullets",
				children: e.bullets.map((e, t) => /* @__PURE__ */ (0, H.jsx)("li", { children: e }, e + t))
			}) : null
		]
	});
}
function Di(e) {
	return e.sections.find((e) => e.id.startsWith("fokus-"))?.body || "";
}
function Oi(e) {
	return e.facts.find((e) => e.label === "Abnahme")?.value || "";
}
function ki(e) {
	let t = Math.max(0, Number(e) || 0);
	return t < 1024 ? `${t} B` : `${(t / 1024).toFixed(1).replace(".", ",")} kB`;
}
function Ai({ model: e }) {
	let t = Di(e), n = Oi(e);
	if (e.layout === "lageplan") return /* @__PURE__ */ (0, H.jsxs)("div", {
		className: "jr-profile jr-profile-lageplan",
		children: [
			/* @__PURE__ */ (0, H.jsxs)("div", {
				className: "jr-profile-kicker",
				children: ["Schwerpunkt · ", e.priority]
			}),
			/* @__PURE__ */ (0, H.jsxs)("div", {
				className: "jr-route",
				"aria-label": "Lage in drei Schritten",
				children: [
					/* @__PURE__ */ (0, H.jsxs)("span", {
						className: "jr-route-step",
						children: [/* @__PURE__ */ (0, H.jsx)("i", { children: "1" }), "Auftrag"]
					}),
					/* @__PURE__ */ (0, H.jsx)("span", {
						className: "jr-route-line",
						"aria-hidden": "true"
					}),
					/* @__PURE__ */ (0, H.jsxs)("span", {
						className: "jr-route-step is-now",
						children: [/* @__PURE__ */ (0, H.jsx)("i", { children: "2" }), e.focusTitle]
					}),
					/* @__PURE__ */ (0, H.jsx)("span", {
						className: "jr-route-line",
						"aria-hidden": "true"
					}),
					/* @__PURE__ */ (0, H.jsxs)("span", {
						className: "jr-route-step",
						children: [/* @__PURE__ */ (0, H.jsx)("i", { children: "3" }), "Belege"]
					})
				]
			}),
			/* @__PURE__ */ (0, H.jsx)("p", { children: t })
		]
	});
	if (e.layout === "werkbank") return /* @__PURE__ */ (0, H.jsxs)("div", {
		className: "jr-profile jr-profile-werkbank",
		children: [
			/* @__PURE__ */ (0, H.jsx)("span", {
				className: "jr-stamp",
				children: e.stamp
			}),
			/* @__PURE__ */ (0, H.jsxs)("div", { children: [/* @__PURE__ */ (0, H.jsxs)("div", {
				className: "jr-profile-kicker",
				children: ["Schwerpunkt · ", e.priority]
			}), /* @__PURE__ */ (0, H.jsx)("p", { children: t })] }),
			/* @__PURE__ */ (0, H.jsxs)("div", {
				className: "jr-delivery",
				children: [/* @__PURE__ */ (0, H.jsx)("b", { children: e.evidence.length }), /* @__PURE__ */ (0, H.jsx)("span", { children: e.kind === "compression" ? "Belege im Zwischenstand" : "Belege im Contract" })]
			})
		]
	});
	if (e.layout === "uhrwerk") return /* @__PURE__ */ (0, H.jsxs)("div", {
		className: "jr-profile jr-profile-uhrwerk",
		children: [/* @__PURE__ */ (0, H.jsxs)("div", {
			className: "jr-margin-note",
			children: [/* @__PURE__ */ (0, H.jsx)("span", { children: "Nachgelesen" }), /* @__PURE__ */ (0, H.jsx)("p", { children: t })]
		}), /* @__PURE__ */ (0, H.jsx)("div", {
			className: "jr-uhrwerk-mark",
			"aria-hidden": "true",
			children: "◷"
		})]
	});
	if (e.layout === "revue") return /* @__PURE__ */ (0, H.jsxs)("div", {
		className: "jr-profile jr-profile-revue",
		children: [/* @__PURE__ */ (0, H.jsxs)("div", {
			className: "jr-objection-head",
			children: [
				/* @__PURE__ */ (0, H.jsx)("span", {
					className: "jr-objection-mark",
					"aria-hidden": "true",
					children: "!"
				}),
				/* @__PURE__ */ (0, H.jsx)("b", { children: e.focusTitle }),
				/* @__PURE__ */ (0, H.jsx)("span", { children: e.priority })
			]
		}), e.issues.length ? /* @__PURE__ */ (0, H.jsx)("ul", {
			className: "jr-objection-list",
			children: e.issues.slice(0, 4).map((e, t) => /* @__PURE__ */ (0, H.jsx)("li", { children: e }, e + t))
		}) : /* @__PURE__ */ (0, H.jsx)("p", { children: t })]
	});
	if (e.layout === "pruefblatt") {
		let r = e.compression;
		return /* @__PURE__ */ (0, H.jsxs)("div", {
			className: "jr-profile jr-profile-pruefblatt",
			children: [
				/* @__PURE__ */ (0, H.jsxs)("div", {
					className: "jr-profile-kicker",
					children: ["Gegenprobe · ", e.priority]
				}),
				/* @__PURE__ */ (0, H.jsxs)("div", {
					className: "jr-checks",
					children: [
						/* @__PURE__ */ (0, H.jsxs)("div", {
							className: e.evidence.length ? "is-ok" : "is-bad",
							children: [
								/* @__PURE__ */ (0, H.jsx)("i", {
									"aria-hidden": "true",
									children: e.evidence.length ? "✓" : "!"
								}),
								/* @__PURE__ */ (0, H.jsx)("span", { children: "Belege" }),
								/* @__PURE__ */ (0, H.jsx)("b", { children: e.evidence.length ? `${e.evidence.length} im ${e.kind === "compression" ? "Zwischenstand" : "Contract"}` : "fehlen" })
							]
						}),
						r ? /* @__PURE__ */ (0, H.jsxs)("div", {
							className: r.savedBytes > 0 ? "is-ok" : "is-bad",
							children: [
								/* @__PURE__ */ (0, H.jsx)("i", {
									"aria-hidden": "true",
									children: r.savedBytes > 0 ? "↓" : "!"
								}),
								/* @__PURE__ */ (0, H.jsx)("span", { children: "Verdichtung" }),
								/* @__PURE__ */ (0, H.jsxs)("b", { children: [
									ki(r.beforeBytes),
									" → ",
									ki(r.afterBytes)
								] })
							]
						}) : /* @__PURE__ */ (0, H.jsxs)("div", {
							className: n ? "is-ok" : "is-bad",
							children: [
								/* @__PURE__ */ (0, H.jsx)("i", {
									"aria-hidden": "true",
									children: n ? "✓" : "!"
								}),
								/* @__PURE__ */ (0, H.jsx)("span", { children: "Abnahme" }),
								/* @__PURE__ */ (0, H.jsx)("b", { children: n ? "notiert" : "fehlt" })
							]
						}),
						/* @__PURE__ */ (0, H.jsxs)("div", {
							className: e.issues.length ? "is-warn" : "is-ok",
							children: [
								/* @__PURE__ */ (0, H.jsx)("i", {
									"aria-hidden": "true",
									children: e.issues.length ? "•" : "✓"
								}),
								/* @__PURE__ */ (0, H.jsx)("span", { children: "Offene Punkte" }),
								/* @__PURE__ */ (0, H.jsx)("b", { children: e.issues.length || "keine" })
							]
						})
					]
				}),
				/* @__PURE__ */ (0, H.jsx)("p", { children: t })
			]
		});
	}
	return null;
}
function ji({ store: e }) {
	let t = V(e, e.selectors.report), [n, r] = (0, _.useState)(""), [i, a] = (0, _.useState)(!1), o = (0, _.useRef)(null), s = (0, _.useRef)(null), c = (0, _.useRef)(null), l = (0, _.useRef)(!1), u = (0, _.useRef)(""), d = t?.job || null, f = t?.settings || {}, p = (0, _.useMemo)(() => ({
		...f,
		note: n
	}), [f, n]), m = (0, _.useMemo)(() => d ? yn(d, p) : null, [d, p]), h = !!m?.compression, g = Array.isArray(t?.queue) ? t.queue.length : 0;
	if ((0, _.useEffect)(() => {
		d?.id && r(String(f.note || ""));
	}, [d?.id, f.note]), (0, _.useEffect)(() => {
		t?.open && d?.id && s.current?.scrollTo?.({
			top: 0,
			behavior: "auto"
		});
	}, [t?.open, d?.id]), (0, _.useEffect)(() => {
		let e = l.current;
		if (!e && t?.open) {
			let e = t.returnToId ? document.getElementById(t.returnToId) : document.activeElement;
			c.current = e && e !== document.body && typeof e.focus == "function" ? e : null, !d && !t.loading && o.current?.focus?.();
		} else if (e && !t?.open) {
			let e = c.current && document.contains(c.current) ? c.current : null;
			c.current = null, e && e.focus?.();
		}
		l.current = !!t?.open;
	}, [
		t?.open,
		t?.loading,
		t?.returnToId,
		d
	]), (0, _.useEffect)(() => {
		if (!t?.open || !d?.id) return;
		let e = `${t.kind || "job"}:${t.id || d.id}:${t.settings?.sound ? "on" : "off"}`;
		u.current !== e && (u.current = e, t.settings?.sound && xn(!0));
	}, [
		t?.open,
		t?.settings?.sound,
		d?.id
	]), (0, _.useEffect)(() => {
		if (!t?.open) return;
		let n = (t) => {
			t.key === "Escape" && (t.preventDefault(), e.closeJobReport());
		};
		return document.addEventListener("keydown", n), () => document.removeEventListener("keydown", n);
	}, [t?.open, e]), !t?.open) return null;
	let v = () => e.closeJobReport();
	return /* @__PURE__ */ (0, H.jsx)("div", {
		className: "jr-overlay is-open",
		id: "job-report",
		role: "presentation",
		onMouseDown: (e) => {
			e.target === e.currentTarget && v();
		},
		children: /* @__PURE__ */ (0, H.jsxs)("article", {
			className: `jr-window is-${m?.statusTone || "ok"} is-layout-${m?.layout || "notiz"}`,
			role: "dialog",
			"aria-modal": "true",
			"aria-labelledby": "jr-title",
			children: [/* @__PURE__ */ (0, H.jsxs)("div", {
				className: "jr-alertbar",
				children: [
					/* @__PURE__ */ (0, H.jsx)("span", {
						className: "jr-beacon",
						"aria-hidden": "true"
					}),
					/* @__PURE__ */ (0, H.jsx)("span", {
						className: "jr-alert-label",
						children: h ? "Zwischenbericht" : "Werkbericht"
					}),
					m ? /* @__PURE__ */ (0, H.jsx)("span", {
						className: "jr-profile-tag",
						children: m.kicker
					}) : null,
					g ? /* @__PURE__ */ (0, H.jsxs)("span", {
						className: "jr-queue",
						children: [
							g,
							" ",
							g === 1 ? "weiterer wartet" : "weitere warten"
						]
					}) : null,
					/* @__PURE__ */ (0, H.jsx)("button", {
						ref: o,
						type: "button",
						className: "ghost jr-close",
						id: "job-report-close",
						onClick: v,
						children: "schließen"
					})
				]
			}), /* @__PURE__ */ (0, H.jsxs)("div", {
				className: "jr-scroll",
				ref: s,
				children: [
					t.loading ? /* @__PURE__ */ (0, H.jsxs)("div", {
						className: "jr-loading",
						role: "status",
						children: [
							/* @__PURE__ */ (0, H.jsx)("span", {
								className: "jr-loading-orb",
								"aria-hidden": "true"
							}),
							/* @__PURE__ */ (0, H.jsx)("b", { children: "Der Bericht wird aus der Akte geholt …" }),
							/* @__PURE__ */ (0, H.jsx)("span", { children: "Contract, Ergebnis und Belege werden gelesen." })
						]
					}) : null,
					t.error ? /* @__PURE__ */ (0, H.jsxs)("div", {
						className: "jr-error",
						role: "alert",
						children: [
							/* @__PURE__ */ (0, H.jsx)("b", { children: "Der Bericht ist nicht lesbar." }),
							/* @__PURE__ */ (0, H.jsx)("span", { children: t.error }),
							/* @__PURE__ */ (0, H.jsx)("button", {
								type: "button",
								className: "ghost",
								onClick: () => {
									let n = t.id || d?.id;
									return n ? t.kind === "compression" ? e.openInterimReport?.(n) : e.openJobReport?.(n) : null;
								},
								children: "erneut versuchen"
							})
						]
					}) : null,
					m ? /* @__PURE__ */ (0, H.jsxs)(H.Fragment, { children: [
						/* @__PURE__ */ (0, H.jsxs)("header", {
							className: "jr-hero",
							children: [
								/* @__PURE__ */ (0, H.jsx)(Ti, {
									accent: m.accent,
									layout: m.layout
								}),
								/* @__PURE__ */ (0, H.jsxs)("div", {
									className: "jr-hero-copy",
									children: [
										/* @__PURE__ */ (0, H.jsxs)("span", {
											className: "jr-kicker",
											children: [
												m.kicker,
												" · ",
												m.stamp
											]
										}),
										/* @__PURE__ */ (0, H.jsx)("h2", {
											id: "jr-title",
											children: m.title
										}),
										/* @__PURE__ */ (0, H.jsxs)("p", { children: [
											m.name,
											" · ",
											m.roleTitle || m.aspect
										] }),
										/* @__PURE__ */ (0, H.jsxs)("div", {
											className: "jr-hero-foot",
											children: [/* @__PURE__ */ (0, H.jsx)("span", { children: m.statusLabel }), /* @__PURE__ */ (0, H.jsx)("span", { children: m.priority })]
										})
									]
								}),
								/* @__PURE__ */ (0, H.jsxs)("div", {
									className: "jr-avatar-frame",
									style: { "--jr-accent": m.accent },
									children: [/* @__PURE__ */ (0, H.jsx)(zt, {
										role: m.avatarRole || m.role,
										size: 76
									}), /* @__PURE__ */ (0, H.jsx)("span", {
										className: "jr-avatar-label",
										children: m.name
									})]
								})
							]
						}),
						/* @__PURE__ */ (0, H.jsxs)("div", {
							className: "jr-speech",
							children: [/* @__PURE__ */ (0, H.jsx)("div", {
								className: "jr-speech-avatar",
								children: /* @__PURE__ */ (0, H.jsx)(zt, {
									role: m.avatarRole || m.role,
									size: 42
								})
							}), /* @__PURE__ */ (0, H.jsxs)("div", {
								className: "jr-bubble",
								children: [/* @__PURE__ */ (0, H.jsxs)("span", { children: [
									m.name,
									" · ",
									m.voice
								] }), /* @__PURE__ */ (0, H.jsxs)("p", { children: [
									"„",
									m.quote,
									"“"
								] })]
							})]
						}),
						/* @__PURE__ */ (0, H.jsxs)("div", {
							className: "jr-controls",
							children: [
								/* @__PURE__ */ (0, H.jsxs)("div", {
									className: "jr-voice",
									children: [
										/* @__PURE__ */ (0, H.jsx)("span", { children: "Stimme" }),
										/* @__PURE__ */ (0, H.jsx)("b", { children: m.name }),
										/* @__PURE__ */ (0, H.jsxs)("small", { children: [m.voice, " · fest vom Agenten"] })
									]
								}),
								/* @__PURE__ */ (0, H.jsxs)("label", { children: [/* @__PURE__ */ (0, H.jsx)("span", { children: "Struktur" }), /* @__PURE__ */ (0, H.jsx)("select", {
									id: "job-report-structure",
									value: f.structure || "kurz",
									onChange: (t) => e.setReportSettings({ structure: t.target.value }),
									children: Bt.map((e) => /* @__PURE__ */ (0, H.jsx)("option", {
										value: e.id,
										children: e.label
									}, e.id))
								})] }),
								/* @__PURE__ */ (0, H.jsxs)("label", {
									className: "jr-sound",
									children: [/* @__PURE__ */ (0, H.jsx)("input", {
										type: "checkbox",
										checked: !!f.sound,
										onChange: (t) => e.setReportSettings({ sound: t.target.checked })
									}), /* @__PURE__ */ (0, H.jsx)("span", { children: "Klang" })]
								})
							]
						}),
						/* @__PURE__ */ (0, H.jsxs)("label", {
							className: "jr-note",
							children: [/* @__PURE__ */ (0, H.jsxs)("span", { children: ["Zusatz für diese Ausgabe ", /* @__PURE__ */ (0, H.jsx)("em", { children: "optional" })] }), /* @__PURE__ */ (0, H.jsx)("textarea", {
								id: "job-report-note",
								maxLength: 320,
								rows: 2,
								value: n,
								placeholder: "Zum Beispiel: „Für das Team kurz erklären, was als Nächstes passiert.“",
								onChange: (e) => r(e.target.value),
								onBlur: () => e.setReportSettings({ note: n })
							})]
						}),
						/* @__PURE__ */ (0, H.jsx)(Ai, { model: m }),
						/* @__PURE__ */ (0, H.jsxs)("div", {
							className: "jr-role-profile",
							children: [
								/* @__PURE__ */ (0, H.jsx)("span", { children: "Rolle" }),
								/* @__PURE__ */ (0, H.jsx)("b", { children: m.roleTitle || m.aspect }),
								/* @__PURE__ */ (0, H.jsxs)("small", { children: [
									"Blick: ",
									m.aspect,
									m.outputs?.length ? ` · Ausgabe: ${m.outputs.join(" · ")}` : ""
								] }),
								m.neverSay?.length ? /* @__PURE__ */ (0, H.jsxs)("small", {
									className: "jr-never",
									children: [
										"Nicht sagen: „",
										m.neverSay.join("“ · „"),
										"“"
									]
								}) : null
							]
						}),
						/* @__PURE__ */ (0, H.jsxs)("div", {
							className: `jr-sheet is-${m.layout}`,
							children: [
								/* @__PURE__ */ (0, H.jsxs)("div", {
									className: "jr-sheet-head",
									children: [/* @__PURE__ */ (0, H.jsxs)("span", { children: [
										m.paperLabel,
										" · ",
										m.name
									] }), /* @__PURE__ */ (0, H.jsxs)("span", { children: [
										h ? "Verdichtung" : "Bericht",
										" ",
										String(h ? m.compressionId : m.jobId || "").slice(-8) || "—"
									] })]
								}),
								m.lead ? /* @__PURE__ */ (0, H.jsx)("p", {
									className: "jr-lead",
									children: m.lead
								}) : null,
								/* @__PURE__ */ (0, H.jsx)("div", {
									className: "jr-sections",
									children: m.sections.map((e) => /* @__PURE__ */ (0, H.jsx)(Ei, { section: e }, e.id))
								}),
								/* @__PURE__ */ (0, H.jsxs)("div", {
									className: "jr-signature",
									children: [
										/* @__PURE__ */ (0, H.jsx)("span", { className: "jr-sign-line" }),
										/* @__PURE__ */ (0, H.jsx)("b", { children: m.name }),
										/* @__PURE__ */ (0, H.jsx)("span", { children: m.aspect }),
										/* @__PURE__ */ (0, H.jsx)("span", { children: "·" }),
										/* @__PURE__ */ (0, H.jsx)("span", { children: m.finishedAt ? new Date(m.finishedAt).toLocaleString("de-DE", {
											dateStyle: "short",
											timeStyle: "short"
										}) : "Zeit nicht erfasst" })
									]
								})
							]
						}),
						/* @__PURE__ */ (0, H.jsxs)("footer", {
							className: "jr-footer",
							children: [/* @__PURE__ */ (0, H.jsxs)("span", {
								className: "jr-shelf-note",
								children: ["Im Büro abgelegt · ", h ? "Zwischenstand bleibt sichtbar" : "bleibt als Aushang sichtbar"]
							}), /* @__PURE__ */ (0, H.jsxs)("div", {
								className: "jr-footer-actions",
								children: [/* @__PURE__ */ (0, H.jsx)("button", {
									type: "button",
									className: "ghost",
									onClick: async () => {
										if (m) try {
											await navigator.clipboard?.writeText?.(bn(m)), a(!0), window.setTimeout(() => a(!1), 1800);
										} catch {
											e.showToast?.("Kopieren nicht erlaubt");
										}
									},
									children: i ? "kopiert" : "Text kopieren"
								}), /* @__PURE__ */ (0, H.jsx)("button", {
									type: "button",
									className: "primary",
									onClick: v,
									children: g ? "nächster Bericht" : h ? "weiter im Lauf" : "zurück ins Büro"
								})]
							})]
						})
					] }) : null
				]
			})]
		})
	});
}
// factory/web/GuildLevelPopup.jsx
var Mi = 4600;
function Ni({ store: e }) {
	let t = V(e, (e) => e.guild?.team || []), n = (0, _.useRef)(/* @__PURE__ */ new Map()), r = (0, _.useRef)(!1), i = (0, _.useRef)(/* @__PURE__ */ new Set()), [a, o] = (0, _.useState)([]);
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
			}, Mi);
			i.current.add(t);
		}
	}, [t]), (0, _.useEffect)(() => () => {
		for (let e of i.current) clearTimeout(e);
		i.current.clear();
	}, []), /* @__PURE__ */ (0, H.jsx)("div", {
		className: "l4-level-popups",
		"aria-live": "polite",
		children: a.map((e) => /* @__PURE__ */ (0, H.jsx)("div", {
			className: "l4-level-popup is-guild",
			children: /* @__PURE__ */ (0, H.jsxs)("span", {
				className: "l4-lp-copy",
				children: [/* @__PURE__ */ (0, H.jsx)("b", { children: e.name }), /* @__PURE__ */ (0, H.jsxs)("span", { children: [
					"Level ",
					e.level,
					" · ",
					e.roleLabel || e.role
				] })]
			})
		}, e.popupId))
	});
}
function Pi(e) {
	if (!e) return "var(--dim)";
	if (e.cooldownMs > 0) return "var(--bad)";
	let t = Number(e.rpm || 0) / Math.max(1, Number(e.learnedLimit || 1));
	return t > .85 ? "var(--bad)" : t > .6 ? "var(--warn)" : Number(e.inflight || 0) > 0 ? "var(--signal)" : "var(--mint)";
}
function Fi(e) {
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
function Ii(e = {}, t = {}, n = [], { now: r = Date.now(), compact: i = !1 } = {}) {
	let a = e && typeof e == "object" ? e : {}, o = t && typeof t == "object" ? t : {}, s = Array.isArray(a.keys) ? a.keys : [], c = Array.isArray(a.providers) ? a.providers : [], l = a.strategy ? String(a.strategy) : "unknown", u = String(a.provider || o.provider?.id || c.find((e) => e.active)?.id || "default"), d = String(a.activeModel || o.modell || o.provider?.model || "—"), f = Fi(a.metrics || null), p = Array.isArray(o.jobs) ? o.jobs : [], m = p.find((e) => e.state === "running" || o.running && e.id === o.running) || null, h = p.find((e) => e.finishedAt && r - new Date(e.finishedAt).getTime() < 6e3) || null, g = o.missions?.current || null, _ = c.length ? c.slice(0, i ? 3 : 4) : [{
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
	}], v = s.reduce((e, t) => e + Number(t.rpm || 0), 0), y = s.reduce((e, t) => e + Number(t.tpm || 0), 0), b = Math.max(1, s.reduce((e, t) => e + Number(t.learnedLimit || 0), 0)), x = Math.max(1, Number(a.rpmLimit || Math.round(b / Math.max(1, s.length)) || b)), S = Math.max(1, Number(a.expectedLimit || s.length * x || b)), C = String(a.endpoint || "—"), w = Math.max(0, Number(a.freeSlots || 0)), T = a.vision?.artDirector || null, E = s.reduce((e, t) => e + Number(t.inflight || 0), 0), D = s.filter((e) => Number(e.cooldownMs || 0) > 0).length, O = !!(m || h || E > 0), k = {
		id: "classifier",
		kind: "classifier",
		x: 112,
		y: 195,
		w: 176,
		h: 112,
		title: m ? xt(m.role, 18) : g?.scope || "Wache am Tor",
		subtitle: m ? xt(m.task || "Auftrag aktiv", 24) : g?.goal ? xt(g.goal, 24) : "Lauscht auf nächste Queste",
		meta: m ? `${Math.max(1, Math.round((m.promptChars || 0) / 4))} Kraft · aktiv` : `${p.length} letzte Taten`,
		active: !!m,
		color: m ? "var(--signal)" : "var(--sky)"
	}, A = {
		id: "gate",
		kind: "gate",
		x: 332,
		y: 195,
		w: 184,
		h: 126,
		title: l === "pinned" ? "Pfad: Gebunden" : l === "spread" ? "Pfad: Verteilt" : "Policy-Gate",
		subtitle: `Reue ${f.regret} · Abwehr ${f.rejects}`,
		meta: `Verlust ${f.loss} · ${_.length} Hallen`,
		active: O,
		color: f.worstLevel === "fail" ? "var(--bad)" : f.worstLevel === "warn" ? "var(--warn)" : O ? "var(--signal)" : "var(--mint)"
	}, j = _.length <= 1 ? 0 : Math.min(96, 268 / Math.max(1, _.length - 1)), M = 195 - (_.length - 1) * j / 2, ee = _.map((e, t) => {
		let n = Array.isArray(e.models) ? e.models : [], r = n.slice(0, i ? 2 : 3), a = !!(e.active || e.id === u || m?.provider && m.provider === e.id), o = Math.round(M + t * j);
		return {
			id: `provider:${e.id}`,
			providerId: e.id,
			kind: "provider",
			x: 576,
			y: o,
			w: 214,
			h: Math.max(76, Math.min(104, 54 + r.length * 14)),
			title: xt(e.name || e.id, 22),
			subtitle: xt(e.defaultModel || d, 26),
			models: r,
			totalModels: n.length,
			free: !!e.free,
			capacity: Number(e.capacity || 0),
			keyCount: Number(e.keyCount || (a ? s.length : 0)),
			active: a,
			hot: a && O,
			color: a ? O ? "var(--signal)" : "var(--sky)" : "var(--dim)"
		};
	}), N = s.slice(0, i ? 4 : 6), P = N.length <= 1 ? 0 : Math.min(66, 292 / Math.max(1, N.length - 1)), te = 195 - (N.length - 1) * P / 2, ne = N.map((e, t) => {
		let n = Number(e.rpm || 0) / Math.max(1, Number(e.learnedLimit || 1)), r = !!(e.inflight > 0 || m && m.key === e.key), i = Math.round(te + t * P);
		return {
			id: `key:${e.key}`,
			keyId: e.key,
			kind: "key",
			x: 848,
			y: i,
			w: 196,
			h: 54,
			title: xt(e.key, 20),
			subtitle: `Atem ${e.rpm || 0}/${e.learnedLimit || 0} · ${e.latency || 0} ms`,
			meta: e.cooldownMs > 0 ? `Ruhezeit ${Math.round(e.cooldownMs / 1e3)}s` : `Fluss ${e.tpm || 0} · rein ${e.ok || 0}/fehl ${e.err || 0}`,
			ratio: Math.max(0, Math.min(1, n)),
			inflight: Number(e.inflight || 0),
			cooldownMs: Number(e.cooldownMs || 0),
			latency: Number(e.latency || 0),
			rpm: Number(e.rpm || 0),
			learnedLimit: Number(e.learnedLimit || 0),
			hot: r,
			color: Pi(e)
		};
	}), re = [];
	re.push({
		id: "e-clf-gate",
		fromX: k.x + k.w / 2,
		fromY: k.y,
		toX: A.x - A.w / 2,
		toY: A.y,
		color: O ? "var(--signal)" : "var(--sky)",
		width: O ? 2.6 : 1.5,
		animated: O,
		opacity: O ? .92 : .45,
		label: m ? "entsandt" : "ruhig"
	});
	let F = ee.find((e) => e.active) || ee[0] || null;
	for (let e of ee) {
		let t = e.active && O;
		re.push({
			id: `e-gate-${e.id}`,
			fromX: A.x + A.w / 2,
			fromY: A.y,
			toX: e.x - e.w / 2,
			toY: e.y,
			color: t ? "var(--signal)" : e.active ? "var(--sky)" : "var(--dim)",
			width: t ? 2.6 : e.active ? 1.8 : 1.1,
			animated: t,
			opacity: t ? .92 : e.active ? .65 : .24,
			label: e.active ? l === "pinned" ? "gebunden" : l === "spread" ? "leitpfad" : "aktiv" : "ersatz"
		});
	}
	if (F) for (let e of ne) {
		let t = e.hot || O && e.cooldownMs === 0 && E === 0 && e === ne[0];
		re.push({
			id: `e-prov-${e.id}`,
			fromX: F.x + F.w / 2,
			fromY: F.y,
			toX: e.x - e.w / 2,
			toY: e.y,
			color: e.cooldownMs > 0 ? "var(--bad)" : t ? e.color : "var(--dim)",
			width: t ? 2.3 : 1.15,
			animated: t,
			opacity: e.cooldownMs > 0 ? .42 : t ? .9 : .3,
			label: e.inflight > 0 ? `${e.inflight} aktiv` : ""
		});
	}
	let ie = (Array.isArray(n) ? n : []).filter((e) => {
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
		live: O,
		strategy: l,
		activeProviderId: u,
		activeModel: d,
		totalRpm: v,
		totalTpm: y,
		totalLimit: b,
		expectedLimit: S,
		rpmLimit: x,
		endpoint: C,
		freeSlots: w,
		artDirector: T,
		totalInflight: E,
		coolingCount: D,
		keysCount: s.length,
		keysShown: N.length,
		providersCount: _.length,
		metrics: f,
		classifierNode: k,
		gateNode: A,
		providerNodes: ee,
		keyNodes: ne,
		edges: re,
		events: ie
	};
}
// factory/web/SmartRouterGraph.jsx
function Li(e, t, n, r) {
	let i = Math.max(24, (n - e) * .48);
	return `M ${e} ${t} C ${e + i} ${t}, ${n - i} ${r}, ${n} ${r}`;
}
function Ri({ store: e, compact: t = !1, onOpenFull: n = null }) {
	let { routing: r, recentRoutingEvents: i, recentEvents: a, status: o, qualityTier: s, reducedMotion: c, focusKey: l } = V(e, e.selectors.routes, Me), [u, d] = (0, _.useState)("gate"), [f, p] = (0, _.useState)(null), m = (0, _.useMemo)(() => i?.length ? i : (a || []).filter((e) => {
		let t = String(e?.type || "");
		return t.startsWith("routing.") || t.startsWith("llm.");
	}), [i, a]), h = (0, _.useMemo)(() => Ii(r || {}, o || {}, m, { compact: t }), [
		r,
		o,
		m,
		t
	]), g = !c && s !== "not", v = (0, _.useMemo)(() => [
		h.classifierNode,
		h.gateNode,
		...h.providerNodes,
		...h.keyNodes
	], [h]).find((e) => e.id === u) || h.gateNode, y = h.keyNodes.find((e) => e.id === f) || null;
	(0, _.useEffect)(() => {
		l && d("key:" + l);
	}, [l]);
	let b = () => /* @__PURE__ */ (0, H.jsx)("div", {
		className: "sr-svg-stage",
		children: /* @__PURE__ */ (0, H.jsxs)("svg", {
			className: "sr-svg",
			viewBox: "0 0 980 390",
			preserveAspectRatio: "xMidYMid meet",
			role: "img",
			"aria-label": "Smart Router Entscheidungs- und Key-Graph",
			children: [
				/* @__PURE__ */ (0, H.jsx)("defs", { children: /* @__PURE__ */ (0, H.jsxs)("filter", {
					id: "sr-glow",
					x: "-25%",
					y: "-25%",
					width: "150%",
					height: "150%",
					children: [/* @__PURE__ */ (0, H.jsx)("feGaussianBlur", {
						stdDeviation: "2.8",
						result: "blur"
					}), /* @__PURE__ */ (0, H.jsxs)("feMerge", { children: [/* @__PURE__ */ (0, H.jsx)("feMergeNode", { in: "blur" }), /* @__PURE__ */ (0, H.jsx)("feMergeNode", { in: "SourceGraphic" })] })]
				}) }),
				/* @__PURE__ */ (0, H.jsx)("g", {
					className: "sr-edges",
					children: h.edges.map((e, t) => {
						let n = Li(e.fromX, e.fromY, e.toX, e.toY), r = "sr-edge" + (e.animated && g ? " is-flow" : g ? " is-idle" : "");
						return /* @__PURE__ */ (0, H.jsxs)("g", { children: [/* @__PURE__ */ (0, H.jsx)("path", {
							className: r,
							d: n,
							stroke: e.color,
							strokeWidth: e.width,
							strokeOpacity: e.opacity,
							filter: e.animated && s === "full" ? "url(#sr-glow)" : void 0
						}), g && (e.animated || t % 2 == 0) ? /* @__PURE__ */ (0, H.jsx)("circle", {
							className: "sr-packet",
							r: e.animated ? 3.5 : 2.1,
							fill: e.animated ? e.color : "#ffe391",
							opacity: e.animated ? .92 : .42,
							children: /* @__PURE__ */ (0, H.jsx)("animateMotion", {
								dur: e.animated ? "1.6s" : "5.4s",
								repeatCount: "indefinite",
								begin: `${(t * .35).toFixed(2)}s`,
								path: n
							})
						}) : null] }, e.id);
					})
				}),
				/* @__PURE__ */ (0, H.jsxs)("g", {
					className: `sr-node${v.id === h.classifierNode.id ? " is-selected" : ""}`,
					onClick: () => d(h.classifierNode.id),
					children: [
						/* @__PURE__ */ (0, H.jsx)("rect", {
							x: h.classifierNode.x - h.classifierNode.w / 2,
							y: h.classifierNode.y - h.classifierNode.h / 2,
							width: h.classifierNode.w,
							height: h.classifierNode.h,
							rx: 13,
							fill: "rgba(26, 17, 11, 0.94)",
							stroke: h.classifierNode.color,
							strokeWidth: h.classifierNode.active ? 1.8 : 1.2
						}),
						/* @__PURE__ */ (0, H.jsx)("text", {
							className: "sr-node-kicker",
							x: h.classifierNode.x,
							y: h.classifierNode.y - 34,
							textAnchor: "middle",
							children: "AUFTRAG / FOKUS"
						}),
						/* @__PURE__ */ (0, H.jsx)("text", {
							className: "sr-node-title",
							x: h.classifierNode.x,
							y: h.classifierNode.y - 12,
							textAnchor: "middle",
							children: h.classifierNode.title
						}),
						/* @__PURE__ */ (0, H.jsx)("text", {
							className: "sr-node-sub",
							x: h.classifierNode.x,
							y: h.classifierNode.y + 8,
							textAnchor: "middle",
							children: h.classifierNode.subtitle
						}),
						/* @__PURE__ */ (0, H.jsx)("text", {
							className: "sr-node-sub",
							x: h.classifierNode.x,
							y: h.classifierNode.y + 28,
							textAnchor: "middle",
							fill: h.classifierNode.color,
							children: h.classifierNode.meta
						})
					]
				}),
				/* @__PURE__ */ (0, H.jsxs)("g", {
					className: `sr-node${v.id === h.gateNode.id ? " is-selected" : ""}`,
					onClick: () => d(h.gateNode.id),
					children: [
						/* @__PURE__ */ (0, H.jsx)("rect", {
							x: h.gateNode.x - h.gateNode.w / 2,
							y: h.gateNode.y - h.gateNode.h / 2,
							width: h.gateNode.w,
							height: h.gateNode.h,
							rx: 15,
							fill: "rgba(32, 21, 14, 0.96)",
							stroke: h.gateNode.color,
							strokeWidth: h.gateNode.active ? 2 : 1.3
						}),
						/* @__PURE__ */ (0, H.jsx)("text", {
							className: "sr-node-kicker",
							x: h.gateNode.x,
							y: h.gateNode.y - 40,
							textAnchor: "middle",
							children: "PFAD-TOR"
						}),
						/* @__PURE__ */ (0, H.jsx)("text", {
							className: "sr-node-title",
							x: h.gateNode.x,
							y: h.gateNode.y - 16,
							textAnchor: "middle",
							children: h.gateNode.title
						}),
						/* @__PURE__ */ (0, H.jsx)("text", {
							className: "sr-node-sub",
							x: h.gateNode.x,
							y: h.gateNode.y + 8,
							textAnchor: "middle",
							children: h.gateNode.subtitle
						}),
						/* @__PURE__ */ (0, H.jsx)("text", {
							className: "sr-node-sub",
							x: h.gateNode.x,
							y: h.gateNode.y + 28,
							textAnchor: "middle",
							fill: h.gateNode.color,
							children: h.gateNode.meta
						}),
						/* @__PURE__ */ (0, H.jsx)("text", {
							className: "sr-node-sub",
							x: h.gateNode.x,
							y: h.gateNode.y + 46,
							textAnchor: "middle",
							children: h.live ? "● Pfad fließt" : "◌ Wache am Tor"
						})
					]
				}),
				h.providerNodes.map((e) => /* @__PURE__ */ (0, H.jsxs)("g", {
					className: `sr-node${v.id === e.id ? " is-selected" : ""}`,
					onClick: () => d(e.id),
					children: [
						/* @__PURE__ */ (0, H.jsx)("rect", {
							x: e.x - e.w / 2,
							y: e.y - e.h / 2,
							width: e.w,
							height: e.h,
							rx: 12,
							fill: e.active ? "rgba(30, 22, 15, 0.96)" : "rgba(20, 14, 10, 0.85)",
							stroke: e.color,
							strokeWidth: e.hot ? 1.9 : e.active ? 1.5 : 1
						}),
						/* @__PURE__ */ (0, H.jsxs)("text", {
							className: "sr-node-kicker",
							x: e.x - e.w / 2 + 12,
							y: e.y - e.h / 2 + 15,
							children: [
								e.active ? "STIMMEN-HALLE" : "ERSATZ-HALLE",
								" ",
								e.free ? "· FREI" : ""
							]
						}),
						/* @__PURE__ */ (0, H.jsx)("text", {
							className: "sr-node-title",
							x: e.x - e.w / 2 + 12,
							y: e.y - e.h / 2 + 32,
							children: e.title
						}),
						e.models.map((t, n) => /* @__PURE__ */ (0, H.jsx)("text", {
							className: "sr-node-sub",
							x: e.x - e.w / 2 + 12,
							y: e.y - e.h / 2 + 49 + n * 14,
							children: `${String(t.id || "").split("/").pop().slice(0, 18)} · Gewicht ${t.weight ?? 1}${t.free ? " (frei)" : ""}`
						}, t.id || n))
					]
				}, e.id)),
				h.keyNodes.length ? h.keyNodes.map((e) => {
					let t = e.w - 24, n = Math.round(t * e.ratio);
					return /* @__PURE__ */ (0, H.jsxs)("g", {
						className: `sr-node${v.id === e.id ? " is-selected" : ""}${f === e.id ? " is-hovered" : ""}`,
						onClick: () => d(e.id),
						onPointerEnter: () => p(e.id),
						onPointerLeave: () => p(null),
						onFocus: () => p(e.id),
						onBlur: () => p(null),
						tabIndex: 0,
						role: "button",
						"aria-label": `Schlüssel ${e.keyId}: ${e.rpm}/${e.learnedLimit} RPM, ${e.latency} ms`,
						children: [
							/* @__PURE__ */ (0, H.jsx)("rect", {
								x: e.x - e.w / 2,
								y: e.y - e.h / 2,
								width: e.w,
								height: e.h,
								rx: 10,
								fill: "rgba(22, 15, 10, 0.94)",
								stroke: e.color,
								strokeWidth: e.hot ? 1.8 : 1.15
							}),
							/* @__PURE__ */ (0, H.jsx)("circle", {
								cx: e.x - e.w / 2 + 14,
								cy: e.y - 11,
								r: 4,
								fill: e.color
							}),
							/* @__PURE__ */ (0, H.jsx)("text", {
								className: "sr-node-title",
								x: e.x - e.w / 2 + 24,
								y: e.y - 7,
								children: e.title
							}),
							/* @__PURE__ */ (0, H.jsx)("text", {
								className: "sr-node-sub",
								x: e.x - e.w / 2 + 12,
								y: e.y + 8,
								children: e.subtitle
							}),
							/* @__PURE__ */ (0, H.jsx)("rect", {
								x: e.x - e.w / 2 + 12,
								y: e.y + 15,
								width: t,
								height: 4,
								rx: 2,
								fill: "rgba(246, 232, 210, 0.12)"
							}),
							/* @__PURE__ */ (0, H.jsx)("rect", {
								x: e.x - e.w / 2 + 12,
								y: e.y + 15,
								width: Math.max(2, n),
								height: 4,
								rx: 2,
								fill: e.color
							})
						]
					}, e.id);
				}) : /* @__PURE__ */ (0, H.jsxs)("g", {
					className: "sr-node",
					children: [
						/* @__PURE__ */ (0, H.jsx)("rect", {
							x: 750,
							y: 163,
							width: 196,
							height: 64,
							rx: 10,
							fill: "rgba(22, 15, 10, 0.9)",
							stroke: "var(--warn)",
							strokeDasharray: "4 4"
						}),
						/* @__PURE__ */ (0, H.jsx)("text", {
							className: "sr-node-title",
							x: 848,
							y: 191,
							textAnchor: "middle",
							children: "Keine Schlüssel"
						}),
						/* @__PURE__ */ (0, H.jsx)("text", {
							className: "sr-node-sub",
							x: 848,
							y: 209,
							textAnchor: "middle",
							children: "Kein Modell im Pool"
						})
					]
				}),
				y ? /* @__PURE__ */ (0, H.jsxs)("g", {
					className: "sr-key-preview",
					transform: `translate(${y.x - y.w / 2}, ${y.y + 36 > 298 ? y.y - 92 : y.y + 36})`,
					pointerEvents: "none",
					"aria-hidden": "true",
					children: [
						/* @__PURE__ */ (0, H.jsx)("rect", {
							width: y.w,
							height: "82",
							rx: "10",
							fill: "rgba(18, 12, 8, 0.98)",
							stroke: y.color,
							strokeWidth: "1.2"
						}),
						/* @__PURE__ */ (0, H.jsx)("text", {
							className: "sr-key-preview-kicker",
							x: "12",
							y: "17",
							children: "SCHLÜSSEL · LIVE"
						}),
						/* @__PURE__ */ (0, H.jsx)("text", {
							className: "sr-key-preview-title",
							x: "12",
							y: "35",
							children: y.keyId
						}),
						/* @__PURE__ */ (0, H.jsx)("text", {
							className: "sr-key-preview-sub",
							x: "12",
							y: "51",
							children: `${y.rpm}/${y.learnedLimit} RPM · ${y.latency} ms`
						}),
						/* @__PURE__ */ (0, H.jsx)("text", {
							className: "sr-key-preview-sub",
							x: "12",
							y: "66",
							children: y.cooldownMs ? `Ruhezeit ${Math.round(y.cooldownMs / 1e3)} s` : `Fluss · ${y.inflight} im Flug`
						})
					]
				}) : null
			]
		})
	});
	return t ? /* @__PURE__ */ (0, H.jsxs)("div", {
		className: "sr-compact-wrap",
		id: "smart-router-preview",
		"aria-label": "Routing-Vorschau",
		children: [/* @__PURE__ */ (0, H.jsxs)("div", {
			className: "sr-head-bar",
			children: [/* @__PURE__ */ (0, H.jsxs)("div", {
				className: "sr-pill-strip",
				children: [
					/* @__PURE__ */ (0, H.jsxs)("span", {
						className: `sr-pill${h.live ? " is-live" : ""}`,
						title: "Live / erwartet aus Key-Anzahl x Provider-RPM",
						children: [
							/* @__PURE__ */ (0, H.jsx)("b", { children: h.strategy }),
							" · ",
							h.totalRpm,
							"/",
							h.expectedLimit,
							" RPM"
						]
					}),
					/* @__PURE__ */ (0, H.jsxs)("span", {
						className: "sr-pill",
						children: [
							h.keysCount,
							" Keys · frei ",
							/* @__PURE__ */ (0, H.jsx)("b", { children: h.freeSlots })
						]
					}),
					/* @__PURE__ */ (0, H.jsxs)("span", {
						className: "sr-pill",
						children: ["Stimme ", /* @__PURE__ */ (0, H.jsx)("b", { children: String(h.activeModel || "—").split("/").pop().slice(0, 18) })]
					})
				]
			}), n ? /* @__PURE__ */ (0, H.jsx)("button", {
				type: "button",
				className: "ghost",
				onClick: n,
				id: "open-router-stage",
				children: "große ansicht"
			}) : null]
		}), b()]
	}) : /* @__PURE__ */ (0, H.jsxs)("div", {
		className: "sr-wrap",
		id: "smart-router-graph",
		"aria-label": "Detailliertes Routing-Netzwerk",
		children: [
			/* @__PURE__ */ (0, H.jsx)("div", {
				className: "sr-head-bar",
				children: /* @__PURE__ */ (0, H.jsxs)("div", {
					className: "sr-pill-strip",
					children: [
						/* @__PURE__ */ (0, H.jsxs)("span", {
							className: `sr-pill${h.live ? " is-live" : ""}`,
							children: ["Router ", /* @__PURE__ */ (0, H.jsx)("b", { children: h.live ? "Aktiv" : "Ruht" })]
						}),
						/* @__PURE__ */ (0, H.jsxs)("span", {
							className: "sr-pill",
							children: ["Strategie ", /* @__PURE__ */ (0, H.jsx)("b", { children: h.strategy })]
						}),
						/* @__PURE__ */ (0, H.jsxs)("span", {
							className: "sr-pill",
							children: ["Stimme ", /* @__PURE__ */ (0, H.jsx)("b", { children: h.activeModel })]
						}),
						/* @__PURE__ */ (0, H.jsxs)("span", {
							className: `sr-pill${h.coolingCount > 0 ? " is-warn" : ""}`,
							title: h.endpoint,
							children: [
								"Schlüssel ",
								/* @__PURE__ */ (0, H.jsx)("b", { children: h.keysCount }),
								h.keysShown < h.keysCount ? ` (${h.keysShown} im Bild)` : "",
								" · Im Flug ",
								/* @__PURE__ */ (0, H.jsx)("b", { children: h.totalInflight }),
								" · ",
								h.totalRpm,
								"/",
								h.expectedLimit,
								" RPM"
							]
						}),
						/* @__PURE__ */ (0, H.jsxs)("span", {
							className: "sr-pill",
							title: "Freie Slots fuer parallele Jobs und Offjobs",
							children: [
								"Parallel ",
								/* @__PURE__ */ (0, H.jsx)("b", { children: h.freeSlots }),
								" frei"
							]
						}),
						/* @__PURE__ */ (0, H.jsxs)("span", {
							className: "sr-pill",
							title: h.endpoint,
							children: ["Endpunkt ", /* @__PURE__ */ (0, H.jsx)("b", { children: h.endpoint.replace(/^https?:\/\//, "").slice(0, 24) })]
						}),
						/* @__PURE__ */ (0, H.jsxs)("span", {
							className: "sr-pill",
							title: "Festes Vision-Modell fuer den Art-Director",
							children: ["Vision ", /* @__PURE__ */ (0, H.jsx)("b", { children: h.artDirector ? String(h.artDirector.model).split("/").pop().slice(0, 20) : "kein Pool-Modell" })]
						})
					]
				})
			}),
			b(),
			/* @__PURE__ */ (0, H.jsxs)("div", {
				className: "sr-footer-grid",
				children: [/* @__PURE__ */ (0, H.jsxs)("div", {
					className: "sr-event-strip",
					children: [/* @__PURE__ */ (0, H.jsxs)("div", {
						className: "sr-box-head",
						children: [/* @__PURE__ */ (0, H.jsx)("span", { children: "Live-Signale" }), /* @__PURE__ */ (0, H.jsxs)("span", { children: [h.events.length, " Zeichen"] })]
					}), /* @__PURE__ */ (0, H.jsx)("div", {
						className: "sr-stream-list",
						children: h.events.length ? h.events.map((e) => /* @__PURE__ */ (0, H.jsxs)("div", {
							className: `sr-stream-row${e.fresh ? " is-fresh" : ""}`,
							children: [
								/* @__PURE__ */ (0, H.jsx)("span", { children: e.time }),
								/* @__PURE__ */ (0, H.jsx)("span", {
									className: "sr-ev-type",
									children: e.type
								}),
								/* @__PURE__ */ (0, H.jsx)("span", {
									className: "sr-ev-msg",
									title: e.msg,
									children: e.msg
								})
							]
						}, e.id)) : /* @__PURE__ */ (0, H.jsxs)("div", {
							className: "sr-stream-row",
							children: [
								/* @__PURE__ */ (0, H.jsx)("span", { children: "--:--:--" }),
								/* @__PURE__ */ (0, H.jsx)("span", {
									className: "sr-ev-type",
									children: "leer"
								}),
								/* @__PURE__ */ (0, H.jsx)("span", {
									className: "sr-ev-msg",
									children: "Router bereit — nächste Entscheidung erscheint live"
								})
							]
						})
					})]
				}), /* @__PURE__ */ (0, H.jsxs)("div", {
					className: "sr-inspector",
					children: [/* @__PURE__ */ (0, H.jsxs)("div", {
						className: "sr-box-head",
						children: [/* @__PURE__ */ (0, H.jsx)("span", { children: "Router-Inspektor" }), /* @__PURE__ */ (0, H.jsx)("span", { children: v.kind })]
					}), /* @__PURE__ */ (0, H.jsxs)("div", {
						className: "sr-kv",
						children: [
							/* @__PURE__ */ (0, H.jsx)("span", { children: "Name" }),
							/* @__PURE__ */ (0, H.jsx)("span", { children: v.title }),
							/* @__PURE__ */ (0, H.jsx)("span", { children: "Stand" }),
							/* @__PURE__ */ (0, H.jsx)("span", { children: v.subtitle || "—" }),
							/* @__PURE__ */ (0, H.jsx)("span", { children: "Auslastung" }),
							/* @__PURE__ */ (0, H.jsx)("span", { children: v.meta || `${v.capacity || 0} RPM-Grenze` }),
							/* @__PURE__ */ (0, H.jsx)("span", { children: "Erwartet" }),
							/* @__PURE__ */ (0, H.jsxs)("span", { children: [
								h.expectedLimit,
								" RPM · ",
								h.keysCount,
								" Keys × ",
								h.rpmLimit
							] }),
							/* @__PURE__ */ (0, H.jsx)("span", { children: "Endpoint" }),
							/* @__PURE__ */ (0, H.jsx)("span", {
								title: h.endpoint,
								children: h.endpoint
							}),
							/* @__PURE__ */ (0, H.jsx)("span", { children: "Vision" }),
							/* @__PURE__ */ (0, H.jsx)("span", { children: h.artDirector ? `${h.artDirector.model} · ${h.artDirector.providerName || h.artDirector.provider}` : "kein Vision-Modell im Pool" }),
							/* @__PURE__ */ (0, H.jsx)("span", { children: "Routing-Werte" }),
							/* @__PURE__ */ (0, H.jsxs)("span", { children: [
								"Umweg ",
								h.metrics.regret,
								" · Abwehr ",
								h.metrics.rejects,
								" · Verlust ",
								h.metrics.loss
							] })
						]
					})]
				})]
			})
		]
	});
}
// factory/ui/swarm-health.js
var zi = Object.freeze([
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
]), Bi = new Map(zi.map((e) => [e.id, e])), Vi = 12e4, Hi = 3e4;
function Ui(e) {
	let t = e?.finishedAt || e?.startedAt || e?.createdAt || 0, n = typeof t == "number" ? t : Date.parse(t);
	return Number.isFinite(n) ? n : 0;
}
function Wi(e, t = []) {
	let n = String(e?.id || ""), r = String(e?.role || ""), i = n === `role-${r}`;
	return t.filter((e) => e ? e.agentId ? e.agentId === n || i && e.role === r : e.role === r : !1).sort((e, t) => Ui(t) - Ui(e));
}
function Gi(e = {}, t = {}) {
	let n = String(e.role || ""), r = String(e.id || n || "agent"), i = Number(t.now || Date.now()), a = Array.isArray(t.jobs) ? t.jobs : [], o = t.currentJob || null, s = t.pingState instanceof Map ? t.pingState.get(n) : t.pingState?.[n] || null, c = t.runningRoles instanceof Set ? t.runningRoles : new Set(t.runningRoles || []), l = Wi(e, a), u = !!(o && (o.agentId && o.agentId === r || !o.agentId && o.role === n || r === `role-${n}`)), d = l.find((e) => e.state === "running") || (u ? o : null), f = !(d || !a.some((e) => e && e.role === n && e.state === "running" && e.agentId && e.agentId !== r)), p = !!d || c.has(n) && !f, m = "idle", h = "bereit im Atelier";
	if (p) {
		let e = Et(d || { state: "running" });
		e.id === "verifying" ? (m = "verifying", h = e.outcome === "cancelling" ? "Abbruch wird geprüft" : `Auftrag in ${e.label}`) : (m = "running", h = d?.task ? `arbeitet: ${String(d.task).slice(0, 48)}` : "arbeitet an Auftrag");
	} else {
		let e = l[0] || null, t = Ui(e), n = t > 0 ? Math.max(0, i - t) : 0, r = e ? Et(e) : null, a = !(!e || r?.id !== "terminal" || r.outcome !== "failed" && r.outcome !== "blocked" && r.outcome !== "warn"), o = l.some((e) => e.state === "waiting" || e.state === "queued");
		a && (!t || n < Vi) ? (m = "failed", h = r.outcome === "blocked" ? "Auftrag blockiert" : r.outcome === "warn" ? "Abschluss mit Warnungen" : `Auftrag fehlgeschlagen (Exit ${e.exit ?? "—"})`) : o || s === "open" ? (m = "waiting", h = s === "open" ? "offener Ping wartet auf Abruf" : "Auftrag wartet in Queue/Delegation") : s === "fetched" || s === "seen" ? (m = "verifying", h = s === "fetched" ? "Ping abgerufen, wird geprüft" : "Ping gelesen, Antwort offen") : e && r?.outcome === "complete" && (!t || n < Hi) && (m = "healthy", h = "Auftrag sauber abgeschlossen");
	}
	let g = Bi.get(m) || Bi.get("idle");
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
function Ki(e = [], t = {}) {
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
		let e = Gi(i, t);
		r.set(i.id, e), n[e.state] = (n[e.state] || 0) + 1, n.total += 1;
	}
	let i = t.connection?.state || "live", a = !!t.cooling, o = Math.max(0, Number(t.blocked?.missions || 0)), s = Math.max(0, Number(t.blocked?.jobs || 0)), c = o || s, l = "nominal", u = "Bühne ruhig", d = "var(--mint)";
	i === "offline" || n.failed > 0 ? (l = "critical", u = n.failed > 0 ? `${n.failed} Fehler` : "Offline", d = "var(--bad)") : c > 0 ? (l = "degraded", u = `${c} blockiert`, d = "var(--warn)") : n.waiting > 0 || a || i === "stale" ? (l = "degraded", u = n.waiting > 0 ? `${n.waiting} wartet` : a ? "Cooldown" : "Veraltet", d = "var(--warn)") : (n.running > 0 || n.verifying > 0) && (l = "active", u = n.running > 0 ? `${n.running} aktiv` : `${n.verifying} prüft`, d = "var(--signal)");
	let f = 100;
	if (n.total > 0 || c > 0) {
		let e = n.failed * 35 + n.waiting * 12 + c * 8 + (a ? 10 : 0) + (i === "offline" ? 40 : i === "stale" ? 15 : 0);
		f = Math.max(0, Math.min(100, Math.round(100 - e / Math.max(1, n.total > 2 ? Math.sqrt(n.total) : 1))));
	} else i === "offline" && (f = 0);
	return {
		counts: n,
		byAgentId: r,
		overall: l,
		overallLabel: u,
		overallColor: d,
		score: f,
		states: zi
	};
}
// factory/ui/l4-scene.js
function qi(e = {}, t = {}, n = { threads: [] }, r = {}, i = Date.now()) {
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
			a.count += 1, !a.topic && e.title && (a.topic = xt(e.title, 22));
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
	])].slice(0, 6), A = (a.agents || []).filter((e) => e.state === "active"), j = /* @__PURE__ */ new Set(), M = /* @__PURE__ */ new Set();
	for (let e of u) g(e) && (e.agentId && j.add(e.agentId), e.role && M.add(e.role));
	let ee = (e) => j.has(e.id) ? 4 : M.has(e.role) ? 3 : D.get(e.role) === "open" ? 2 : +((e.jobs || 0) > 0), N = A.slice().sort((e, t) => ee(t) - ee(e) || (t.jobs || 0) - (e.jobs || 0) || (t.tokens || 0) - (e.tokens || 0) || String(e.id).localeCompare(String(t.id))).slice(0, 6), P = new Set(N.map((e) => e.role));
	for (let e of M) P.has(e) || (N.unshift({
		id: "role-" + e,
		role: e,
		owner: "main",
		jobs: 0,
		tokens: 0,
		state: "active"
	}), P.add(e));
	if (N.length > 6 && (N.length = 6), !N.length) for (let e of k) N.push({
		id: "role-" + e,
		role: e,
		owner: "main",
		jobs: 0,
		tokens: 0,
		state: "declared"
	});
	let te = /* @__PURE__ */ new Map();
	for (let e of N) te.has(e.role) || te.set(e.role, e.id);
	let ne = new Map(u.map((e) => [e.id, e.role])), re = Tt({
		nodes: N,
		jobs: u,
		pairs: E,
		runningRoles: M,
		pingState: D,
		roleOfJob: ne,
		nodeOfRole: te
	}), F = re.posOf, ie = re.nodeTiers, ae = re.hierarchyActive, oe = [], se = /* @__PURE__ */ new Set();
	for (let e of u) {
		if (!e.parentId) continue;
		let t = ne.get(e.parentId);
		if (!t) continue;
		let n = te.get(t), r = te.get(e.role);
		if (!n || !r || n === r) continue;
		let i = t + ">" + e.role;
		if (se.has(i)) continue;
		se.add(i);
		let a = F.get(n), o = F.get(r);
		a && o && oe.push({
			id: e.id,
			parentId: e.parentId,
			fromId: n,
			toId: r,
			parentRole: t,
			childRole: e.role,
			fromPos: a,
			toPos: o,
			task: xt(e.task, 24),
			state: e.state || "queued",
			isLive: e.state === "running" || e.state === "waiting" || e.state === "queued"
		});
	}
	let ce = O.filter((e) => e.author === "main").length + O.reduce((e, t) => e + (t.comments || []).filter((e) => e.author === "main").length, 0), le = yt(m, h), ue = le === "bad" ? "var(--bad)" : le === "warm" ? "var(--warn)" : "var(--signal)", de = bt(x), fe = bt(C), pe = (m > .75 ? .9 : 1.6) + "s", me = Ir(r?.progression || null), I = Br(r?.progression || null, r?.teamSlots || []), L = Ki(N, {
		jobs: u,
		currentJob: _,
		pingState: D,
		runningRoles: M,
		now: i,
		connection: c,
		cooling: h,
		blocked: {
			missions: Number(a.blockedMissions || 0),
			jobs: Number(a.blockedJobs || 0),
			escalations: Number(a.openEscalations || 0)
		}
	}), he = a.missions?.current || null, ge = _?.agentId || (_?.role ? te.get(_.role) : null), _e = ge ? F.get(ge) : null, R = _e ? {
		nx: Number((_e.x / ht).toFixed(3)),
		ny: Number((1 - _e.y / 560).toFixed(3))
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
		color: le,
		stroke: ue,
		dur: pe,
		upW: de,
		downW: fe,
		upTok: x,
		upEst: S,
		downTok: C,
		live: y,
		currentJob: _,
		recentJob: v,
		activeAgents: A,
		nodes: N,
		pairs: E,
		pingState: D,
		runningRoles: M,
		posOf: F,
		nodeTiers: ie,
		hierarchyActive: ae,
		delegations: oe,
		mission: he,
		nodeOfRole: te,
		roleOfJob: ne,
		mainPosts: ce,
		provider: a.provider || null,
		routingStrategy: o.strategy || "spread",
		activeModel: o.activeModel || a.modell || a.provider?.model || "",
		providersCount: Array.isArray(o.providers) ? o.providers.length : 1,
		focusPoint: R,
		running: a.running || null,
		dynamic: a.dynamic || [],
		dx: gt.dx,
		dy: gt.dy,
		px: _t.px,
		py: _t.py,
		connection: c,
		progression: me,
		swarmProgress: I,
		swarmHealth: L,
		recentEvents: Array.isArray(r?.recentEvents) ? r.recentEvents : []
	};
}
var Ji = Object.freeze([
	"morning",
	"midday",
	"dusk",
	"night",
	"storm",
	"deepnight"
]), Yi = Object.freeze({
	morning: Object.freeze({
		label: "Morgen",
		filter: "none"
	}),
	midday: Object.freeze({
		label: "Mittag",
		filter: "none"
	}),
	dusk: Object.freeze({
		label: "Daemmerung",
		filter: "saturate(0.94) brightness(0.96)"
	}),
	night: Object.freeze({
		label: "Nacht",
		filter: "brightness(0.72) saturate(0.86)"
	}),
	storm: Object.freeze({
		label: "Sturm",
		filter: "grayscale(0.45) brightness(0.82)"
	}),
	deepnight: Object.freeze({
		label: "Nachtschicht",
		filter: "brightness(0.55) saturate(0.7)"
	})
}), Xi = new Set(Ji);
function Zi(e) {
	let t = String(e || "");
	return Xi.has(t) ? t : "morning";
}
function Qi(e) {
	return `/ui/room-${Zi(e)}-stage.png`;
}
function $i(e) {
	return `/ui/room-${Zi(e)}.png`;
}
function ea(e = /* @__PURE__ */ new Date(), t = []) {
	let n = e instanceof Date ? e.getTime() : Number(e) || Date.now();
	if ((t || []).some((e) => {
		if (!e || !e.finishedAt) return !1;
		let t = new Date(e.finishedAt).getTime();
		return Number.isFinite(t) ? n - t < 9e4 && e.exit !== void 0 && e.exit !== null && Number(e.exit) !== 0 : !1;
	})) return "storm";
	let r = new Date(n).getHours();
	return r < 5 ? "deepnight" : r < 10 ? "morning" : r < 16 ? "midday" : r < 20 ? "dusk" : "night";
}
function W(e) {
	return `/ui/prop-${e}.png`;
}
var ta = Object.freeze([
	Object.freeze({
		id: "pendant",
		className: "is-pendant",
		height: "30%"
	}),
	Object.freeze({
		id: "fern",
		className: "is-fern",
		height: "26%"
	}),
	Object.freeze({
		id: "papers",
		className: "is-papers",
		height: "9%"
	}),
	Object.freeze({
		id: "mug",
		className: "is-mug",
		height: "7%"
	}),
	Object.freeze({
		id: "toolbox",
		className: "is-toolbox",
		height: "13%"
	})
]), na = Object.freeze([
	"shinon",
	"vannon",
	"lhytaria",
	"lillith",
	"jenova"
]), ra = Object.freeze([
	"idle",
	"active",
	"review",
	"waiting",
	"failed",
	"done"
]);
function ia(e, t = "idle") {
	return na.includes(String(e || "")) ? `/ui/state-${e}-${ra.includes(String(t)) ? String(t) : "idle"}-cut.png` : null;
}
var aa = Object.freeze([
	"shinon",
	"vannon",
	"lhytaria",
	"lillith"
]);
function oa(e) {
	return aa.includes(String(e));
}
var sa = Object.freeze(["a", "b"]);
function ca(e, t) {
	return `guild-${aa.includes(String(e)) ? String(e) : aa[0]}-${t}.png`;
}
function la(e, t = "a") {
	return `/ui/${ca(e, sa.includes(String(t)) ? String(t) : "a")}?v=3`;
}
function ua(e) {
	return `/ui/${ca(e, "photo")}?v=3`;
}
// factory/web/ui/stage/RoomStage.jsx
function da({ situation: e = "morning", reducedMotion: t = !1 }) {
	let n = Zi(e), [r, i] = (0, _.useState)(() => /* @__PURE__ */ new Set()), [a, o] = (0, _.useState)(0), s = (0, _.useRef)(n);
	(0, _.useEffect)(() => {
		s.current !== n && (s.current = n, t || o((e) => e + 1));
	}, [n, t]);
	let c = [Qi(n), $i(n)].find((e) => !r.has(e)) || null, l = Yi[n], u = (e) => i((t) => {
		let n = new Set(t);
		return n.add(e), n;
	});
	return /* @__PURE__ */ (0, H.jsxs)("div", {
		className: "pn-room" + (a && !t ? " has-wipe" : ""),
		"data-situation": n,
		"data-room": c ? "live" : "empty",
		children: [
			c ? /* @__PURE__ */ (0, H.jsx)("img", {
				className: "pn-room-img",
				src: c,
				alt: "",
				"aria-hidden": "true",
				draggable: "false",
				style: { filter: l?.filter || "none" },
				onError: () => u(c)
			}) : null,
			/* @__PURE__ */ (0, H.jsx)("div", {
				className: "pn-room-props",
				"aria-hidden": "true",
				children: ta.map((e) => /* @__PURE__ */ (0, H.jsx)("img", {
					className: e.className,
					src: W(e.id),
					alt: "",
					draggable: "false",
					style: { height: e.height },
					onError: (e) => {
						e.currentTarget.style.display = "none";
					}
				}, e.id))
			}),
			a && !t ? /* @__PURE__ */ (0, H.jsx)("div", { className: "pn-room-wipe" }, a) : null,
			/* @__PURE__ */ (0, H.jsx)("div", {
				className: "pn-room-veil",
				"aria-hidden": "true"
			})
		]
	});
}
// factory/web/ui/stage/SkillFx.jsx
function fa(e) {
	if (e === "dashed") return "6 4";
	if (e === "dotted") return "2 4";
	if (e === "orbit") return "10 5";
}
function pa({ act: e, x: t, y: n, index: r }) {
	let i = Lr(e.animationSpec), a = !!e.isSecretPower, o = a ? 3 : Number(e.level) >= 2 ? 2 : 1, s = 40 + r * 5 + (a ? 8 : 0), c = fa(i.trailStyle), l = zr(i.auraShape, t, n, s), u = a ? Math.min(10, i.particleCount * 2) : Math.min(8, i.particleCount);
	return /* @__PURE__ */ (0, H.jsxs)("g", {
		className: "skill-custom-fx preset-" + i.preset + " shape-" + i.auraShape + " intensity-" + i.intensity + " sfx-tier-" + o + (a ? " is-fusion" : ""),
		"data-skill-fx": e.skillKey,
		"data-skill-tier": o,
		style: {
			"--fx-c1": i.primaryColor,
			"--fx-c2": i.secondaryColor,
			"--fx-dur": Math.max(900, i.durationMs) + "ms"
		},
		children: [
			l ? /* @__PURE__ */ (0, H.jsx)("path", {
				className: "skill-fx-shape",
				d: l,
				strokeDasharray: c
			}) : /* @__PURE__ */ (0, H.jsx)("circle", {
				className: "skill-fx-shape",
				cx: t,
				cy: n,
				r: s,
				strokeDasharray: c
			}),
			i.auraShape === "wave" || a ? /* @__PURE__ */ (0, H.jsx)("circle", {
				className: "skill-fx-shape is-outer",
				cx: t,
				cy: n,
				r: s + 6,
				strokeDasharray: c
			}) : null,
			o >= 2 ? /* @__PURE__ */ (0, H.jsx)("g", {
				className: "sfx-orbit",
				style: {
					"--sfx-cx": t + "px",
					"--sfx-cy": n + "px"
				},
				children: Array.from({ length: u }, (e, r) => {
					let o = Math.PI * 2 / u * r - Math.PI / 2, c = (t + Math.cos(o) * (s + 1)).toFixed(1), l = (n + Math.sin(o) * (s + 1)).toFixed(1), d = (r * (i.durationMs / Math.max(2, u)) * .45).toFixed(0);
					return /* @__PURE__ */ (0, H.jsx)("circle", {
						className: "skill-fx-particle",
						cx: c,
						cy: l,
						r: i.intensity >= 3 || a ? 2.8 : 2.2,
						style: { "--fx-delay": d + "ms" }
					}, r);
				})
			}) : null,
			a ? /* @__PURE__ */ (0, H.jsx)("circle", {
				className: "sfx-gravity",
				cx: t,
				cy: n,
				r: s + 12
			}) : null,
			/* @__PURE__ */ (0, H.jsx)("circle", {
				className: "sfx-anchor",
				cx: t,
				cy: n + 30,
				r: a ? 2 : 1.5
			})
		]
	});
}
function ma({ nodes: e = [], posOf: t, jobs: n = [], progression: r = null, recentEvents: i = [], now: a }) {
	let o = (0, _.useMemo)(() => Ir(r), [r]), s = (0, _.useMemo)(() => {
		let r = [];
		for (let s of e) {
			let e = t?.get(s.id);
			if (!e) continue;
			let c = Rr(s, n, o, i, a);
			c.length && r.push({
				id: s.id,
				x: e.x,
				y: e.y,
				activations: c
			});
		}
		return r;
	}, [
		e,
		t,
		n,
		o,
		i,
		a
	]);
	return s.length ? /* @__PURE__ */ (0, H.jsx)("g", {
		className: "pn-fx",
		"aria-hidden": "true",
		children: s.map((e) => e.activations.slice(0, 2).map((t, n) => /* @__PURE__ */ (0, H.jsx)(pa, {
			act: t,
			x: e.x,
			y: e.y,
			index: n
		}, e.id + ":" + (t.skillKey || n) + ":" + n)))
	}) : null;
}
// factory/web/ui/stage/SwarmStage.jsx
var ha = new Map(zi.map((e) => [e.id, e]));
function ga(e) {
	let [t, n] = (0, _.useState)(() => /* @__PURE__ */ new Date());
	return (0, _.useEffect)(() => {
		let e = setInterval(() => n(/* @__PURE__ */ new Date()), 6e4);
		return () => clearInterval(e);
	}, []), (0, _.useMemo)(() => ea(t, e), [t, e]);
}
function _a(e, t) {
	return `${(Number(e) || 0) / t * 100}%`;
}
function va(e, t) {
	return `${Math.min(.72, Math.max(.18, (Number(e) || 0) / t)) * 100}%`;
}
function ya({ from: e, to: t, state: n = "idle", live: r = !1 }) {
	return !e || !t ? null : /* @__PURE__ */ (0, H.jsx)("line", {
		x1: e.x,
		y1: e.y,
		x2: t.x,
		y2: t.y,
		className: "pn-wire is-" + n + (r ? " is-live" : "")
	});
}
function ba({ x: e, y: t, kind: n, label: r, detail: i, title: a }) {
	let o = (e, t, n) => Math.min(n, Math.max(t, e)), s = o(Number(e) / ht * 100, 0, 100), c = o(Number(t) / 560 * 100, 0, 100), l = s > 78 ? "right" : s < 22 ? "left" : "center", u = c > 74 ? "bottom" : c < 26 ? "top" : "center", d = {};
	return l === "right" ? d.right = `${100 - s}%` : d.left = `${s}%`, u === "bottom" ? d.bottom = `${100 - c}%` : d.top = `${c}%`, /* @__PURE__ */ (0, H.jsxs)("div", {
		className: "pn-service is-" + n + " is-x-" + l + " is-y-" + u,
		style: d,
		"aria-label": a ? `${r}: ${i} (${a})` : `${r}: ${i}`,
		title: a || void 0,
		children: [
			/* @__PURE__ */ (0, H.jsx)("span", {
				className: "pn-service-dot",
				"aria-hidden": "true"
			}),
			/* @__PURE__ */ (0, H.jsx)("b", { children: r }),
			/* @__PURE__ */ (0, H.jsx)("i", { children: i })
		]
	});
}
function xa({ store: e, stageBridge: t }) {
	let n = (0, _.useMemo)(() => e.selectors.stage(e.getState()), []), [r, i] = (0, _.useState)(n), [a, o] = (0, _.useState)(() => Date.now()), [s, c] = (0, _.useState)(null), l = (0, _.useRef)(null), u = (0, _.useRef)(0), d = (0, _.useRef)({
		x: 0,
		y: 0
	}), f = (e, t) => {
		let n = l.current;
		n?.style?.setProperty && (n.style.setProperty("--pn-dx", e.toFixed(3)), n.style.setProperty("--pn-dy", t.toFixed(3)));
	}, p = (e) => {
		if (r.reducedMotion || r.qualityTier === "not") return;
		let t = e.currentTarget.getBoundingClientRect();
		t.width && t.height && (d.current = {
			x: ((e.clientX - t.left) / t.width - .5) * 2,
			y: ((e.clientY - t.top) / t.height - .5) * 2
		}, u.current ||= requestAnimationFrame(() => {
			u.current = 0, f(d.current.x, d.current.y);
		}));
	}, m = () => {
		u.current && cancelAnimationFrame(u.current), u.current = 0, d.current = {
			x: 0,
			y: 0
		}, f(0, 0);
	};
	(0, _.useEffect)(() => {
		(r.reducedMotion || r.qualityTier === "not") && m();
	}, [r.reducedMotion, r.qualityTier]), (0, _.useEffect)(() => () => {
		u.current && cancelAnimationFrame(u.current);
	}, []), (0, _.useEffect)(() => {
		i(e.selectors.stage(e.getState()));
		let t = e.subscribeSelector(e.selectors.stage, (e) => i(e), Me), n = setInterval(() => o(Date.now()), 15e3);
		return () => {
			t(), clearInterval(n);
		};
	}, [e]);
	let h = r.status || {
		jobs: [],
		agents: []
	}, g = (0, _.useMemo)(() => qi(h, r.routing || { keys: [] }, r.board || { threads: [] }, {
		...r,
		recentEvents: r.recentEvents || []
	}, a), [
		h,
		r,
		a
	]), v = ga(h.jobs || []), y = Yi[v]?.label || v, b = (0, _.useMemo)(() => be(h.agents || []), [h.agents]), x = {
		x: 58,
		y: 280
	}, S = r.routing?.keys || [], C = S.reduce((e, t) => e + (t.rpm || 0), 0), w = Math.max(1, S.reduce((e, t) => e + (t.learnedLimit || 0), 0)), T = g.nodes || [], E = T.every((e) => g.posOf.get(e.id)), D = (t) => {
		t && e.openAgentDossier(t, null).catch((t) => e.showToast("Agent nicht lesbar: " + t.message));
	};
	return /* @__PURE__ */ (0, H.jsxs)("div", {
		ref: l,
		className: "pn-stage",
		onPointerMove: p,
		onPointerLeave: m,
		onPointerCancel: m,
		"data-room-state": v,
		"data-nodes": T.length,
		"data-hover": s || void 0,
		"data-live": g.currentJob ? "1" : "0",
		children: [/* @__PURE__ */ (0, H.jsx)("div", {
			className: "pn-stage-bleed",
			"aria-hidden": "true",
			children: /* @__PURE__ */ (0, H.jsx)("img", {
				src: Qi(v),
				alt: "",
				draggable: "false",
				onError: (e) => {
					e.currentTarget.parentElement.style.display = "none";
				}
			})
		}), /* @__PURE__ */ (0, H.jsxs)("div", {
			className: "pn-arena",
			children: [
				/* @__PURE__ */ (0, H.jsx)(da, {
					situation: v,
					reducedMotion: !!r.reducedMotion
				}),
				/* @__PURE__ */ (0, H.jsxs)("svg", {
					className: "pn-wires",
					viewBox: `0 0 ${ht} 560`,
					preserveAspectRatio: "none",
					"aria-hidden": "true",
					children: [
						E ? T.map((e) => /* @__PURE__ */ (0, H.jsx)(ya, {
							from: x,
							to: g.posOf.get(e.id),
							state: g.swarmHealth?.byAgentId?.get(e.id)?.state || "idle",
							live: !!g.currentJob
						}, "owner-" + e.id)) : null,
						/* @__PURE__ */ (0, H.jsx)(ma, {
							nodes: E ? T : [],
							posOf: g.posOf,
							jobs: h.jobs || [],
							progression: r.progression,
							recentEvents: r.recentEvents || [],
							now: a
						}),
						E ? [...g.pairs].map(([e, t]) => {
							let [n, r] = e.split("|"), i = g.nodeOfRole.get(n), a = g.nodeOfRole.get(r);
							return /* @__PURE__ */ (0, H.jsx)(ya, {
								from: g.posOf.get(i),
								to: g.posOf.get(a),
								state: t.state
							}, "pair-" + e);
						}) : null
					]
				}),
				/* @__PURE__ */ (0, H.jsxs)("div", {
					className: "pn-owner",
					style: {
						left: `clamp(52px, ${_a(x.x, ht)}, calc(100% - 52px))`,
						top: va(x.y, 560)
					},
					children: [/* @__PURE__ */ (0, H.jsx)("span", {
						className: "pn-owner-face",
						"aria-hidden": "true",
						children: /* @__PURE__ */ (0, H.jsx)("img", {
							src: mt("orchestrator").portrait,
							alt: "",
							draggable: "false"
						})
					}), /* @__PURE__ */ (0, H.jsxs)("span", {
						className: "pn-owner-copy",
						children: [
							/* @__PURE__ */ (0, H.jsx)("b", { children: mt("orchestrator").name }),
							/* @__PURE__ */ (0, H.jsx)("i", { children: "Orchestrator" }),
							/* @__PURE__ */ (0, H.jsx)("em", { children: g.currentJob ? "fuehrt " + (g.currentJob.role || "einen Lauf") : "bereit" })
						]
					})]
				}),
				E ? T.map((e) => {
					let n = b.get(e.id) || null, i = mt(e.role, n), a = g.swarmHealth?.byAgentId?.get(e.id)?.state || "idle", o = Sa(i, n, a), l = ha.get(a) || ha.get("idle"), u = r.healthFilter && a !== r.healthFilter, d = r.focusAgent === e.id;
					return /* @__PURE__ */ (0, H.jsxs)("button", {
						type: "button",
						className: "pn-node" + (u ? " is-dim" : "") + (d ? " is-focus" : "") + (s === e.id ? " is-hover" : ""),
						"data-agent": e.id,
						"data-role": e.role,
						"data-cast": I(e.role),
						"data-state": a,
						style: {
							left: _a(g.posOf.get(e.id).x, ht),
							top: va(g.posOf.get(e.id).y, 560),
							"--ring": i.accent
						},
						onClick: () => D(e.id),
						onPointerEnter: () => {
							c(e.id), t?.setPointerTarget?.(e.id);
						},
						onPointerLeave: () => {
							c(null), t?.setPointerTarget?.(null);
						},
						onFocus: () => {
							c(e.id), t?.setPointerTarget?.(e.id);
						},
						onBlur: () => {
							c(null), t?.setPointerTarget?.(null);
						},
						title: `${i.name} · ${e.role} · ${l.label}`,
						"aria-label": `${i.name}, ${e.role}, ${l.label}`,
						children: [/* @__PURE__ */ (0, H.jsxs)("span", {
							className: "pn-face",
							children: [/* @__PURE__ */ (0, H.jsx)("img", {
								src: o,
								alt: "",
								draggable: "false"
							}), /* @__PURE__ */ (0, H.jsx)("span", {
								className: "pn-state-dot is-" + a,
								"aria-hidden": "true"
							})]
						}), /* @__PURE__ */ (0, H.jsxs)("span", {
							className: "pn-plate",
							children: [/* @__PURE__ */ (0, H.jsx)("b", { children: i.name }), /* @__PURE__ */ (0, H.jsx)("em", {
								className: "pn-word is-" + a,
								children: l.label
							})]
						})]
					}, e.id);
				}) : null,
				T.length ? null : /* @__PURE__ */ (0, H.jsx)("p", {
					className: "pn-empty",
					children: "Keine Agenten im Werk. Die Buehne bleibt leer, bis Arbeit da ist."
				}),
				/* @__PURE__ */ (0, H.jsx)(ba, {
					x: g.dx,
					y: g.dy,
					kind: "daemon",
					label: "Daemon",
					detail: Number.isFinite(g.ratio) ? Math.round(g.ratio * 100) + "% Last" : "—"
				}),
				/* @__PURE__ */ (0, H.jsx)(ba, {
					x: g.px,
					y: g.py,
					kind: "provider",
					label: "Provider",
					detail: `${C}/${w} RPM`,
					title: g.activeModel || "kein Modell"
				}),
				/* @__PURE__ */ (0, H.jsx)("span", {
					className: "pn-situation",
					title: "Situation der Buehne (Uhr und letzter Fehlschlag)",
					children: y
				})
			]
		})]
	});
}
function Sa(e, t, n) {
	return t && ia(t, n) || e.portrait;
}
// factory/web/ui/panels.jsx
function Ca({ store: e }) {
	let t = e.selectors.toast(e.getState());
	return /* @__PURE__ */ (0, H.jsx)("div", {
		className: "toast" + (t.visible ? " show" : ""),
		id: "toast",
		role: "status",
		"aria-live": "polite",
		children: t.message
	});
}
function wa() {
	let e = S();
	return e.set("topbar", {
		id: "topbar",
		mount: ({ store: e }) => /* @__PURE__ */ (0, H.jsx)(Xe, { store: e })
	}), e.set("sidebar", {
		id: "sidebar",
		mount: ({ store: e }) => /* @__PURE__ */ (0, H.jsx)(ft, { store: e })
	}), e.add("rail", {
		id: "chat",
		label: "Büro",
		order: 10,
		pane: "full",
		anchor: "p-chats",
		mount: ({ store: e }) => /* @__PURE__ */ (0, H.jsx)(Dn, { store: e })
	}), e.add("rail", {
		id: "mission",
		label: "Forum",
		order: 20,
		pane: "split",
		anchor: "p-board",
		badge: ({ openPings: e }) => e,
		mount: ({ store: e }) => /* @__PURE__ */ (0, H.jsxs)(H.Fragment, { children: [/* @__PURE__ */ (0, H.jsx)(Kn, { store: e }), /* @__PURE__ */ (0, H.jsx)(Yn, { store: e })] })
	}), e.add("rail", {
		id: "monitor",
		label: "Verlauf",
		order: 30,
		pane: "monitor",
		anchor: "p-ledger",
		subnav: !0,
		group: !0,
		badge: ({ liveCount: e, jobsTotal: t }) => e || t
	}), e.add("monitor", {
		id: "ledger",
		label: "Vorgänge",
		order: 10,
		anchor: "p-ledger",
		mount: ({ store: e }) => /* @__PURE__ */ (0, H.jsx)(Xn, { store: e })
	}), e.add("monitor", {
		id: "trace",
		label: "Strom",
		order: 20,
		anchor: "p-trace",
		mount: ({ store: e, stageBridge: t }) => /* @__PURE__ */ (0, H.jsx)(er, {
			store: e,
			stageBridge: t
		})
	}), e.add("monitor", {
		id: "sessions",
		label: "Sessions",
		order: 40,
		anchor: "p-sessions",
		mount: ({ store: e }) => /* @__PURE__ */ (0, H.jsx)(Bn, { store: e })
	}), e.add("stage", {
		id: "swarm",
		label: "Gilde",
		order: 10,
		mount: ({ store: e, stageBridge: t }) => /* @__PURE__ */ (0, H.jsx)(xa, {
			store: e,
			stageBridge: t
		})
	}), e.add("stage", {
		id: "router",
		label: "Routing",
		order: 20,
		mount: ({ store: e }) => /* @__PURE__ */ (0, H.jsx)(Ri, { store: e })
	}), e.add("overlay", {
		id: "drawer",
		order: 10,
		mount: ({ store: e, stageBridge: t }) => /* @__PURE__ */ (0, H.jsx)(Xr, {
			store: e,
			stageBridge: t
		})
	}), e.add("overlay", {
		id: "release",
		order: 20,
		mount: ({ store: e }) => /* @__PURE__ */ (0, H.jsx)(Qr, { store: e })
	}), e.add("overlay", {
		id: "level",
		order: 30,
		mount: ({ store: e }) => /* @__PURE__ */ (0, H.jsx)(wi, { store: e })
	}), e.add("overlay", {
		id: "guild-level",
		order: 40,
		mount: ({ store: e }) => /* @__PURE__ */ (0, H.jsx)(Ni, { store: e })
	}), e.add("overlay", {
		id: "report",
		order: 45,
		mount: ({ store: e }) => /* @__PURE__ */ (0, H.jsx)(ji, { store: e })
	}), e.add("overlay", {
		id: "toast",
		order: 50,
		mount: ({ store: e }) => /* @__PURE__ */ (0, H.jsx)(Ca, { store: e })
	}), e;
}
// factory/web/BuehnenText.jsx
var Ta = 320, Ea = 900, Da = 240;
function Oa() {
	return typeof window < "u" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}
function ka({ store: e }) {
	let t = V(e, (e) => e.guild), n = V(e, (e) => e.idleDialog), r = V(e, (e) => e.board), i = V(e, (e) => e.recentEvents), a = V(e, (e) => e.reducedMotion), [o, s] = (0, _.useState)([]), [c, l] = (0, _.useState)(!1), [u, d] = (0, _.useState)([]), [f, p] = (0, _.useState)(null), [m, h] = (0, _.useState)(null), [g, v] = (0, _.useState)(!1), [y, b] = (0, _.useState)(null), [x, S] = (0, _.useState)(null), C = (0, _.useRef)(null), w = (0, _.useRef)(/* @__PURE__ */ new Set()), T = (0, _.useRef)(/* @__PURE__ */ new Set()), E = (0, _.useRef)(0), D = (e, t) => {
		let n = setTimeout(() => {
			T.current.delete(n), e();
		}, t);
		return T.current.add(n), n;
	}, O = () => {
		for (let e of T.current) clearTimeout(e);
		T.current.clear();
	};
	(0, _.useEffect)(() => {
		if (!c) return;
		let e = (e) => {
			e.key === "Escape" && l(!1);
		};
		return document.addEventListener("keydown", e), () => document.removeEventListener("keydown", e);
	}, [c]), (0, _.useEffect)(() => {
		if (t) return;
		let e = !0;
		return N("/api/identities").then((t) => {
			e && s((Array.isArray(t?.identities) ? t.identities : []).filter((e) => e?.latest?.stage || e?.stageText));
		}).catch(() => {}), () => {
			e = !1;
		};
	}, [t]);
	let k = (0, _.useMemo)(() => bi({
		board: r,
		recentEvents: i,
		guild: t,
		fallback: o,
		idleDialog: n
	}), [
		r,
		i,
		t,
		o,
		n
	]);
	(0, _.useEffect)(() => {
		let e = k.filter((e) => !w.current.has(e.id));
		if (!e.length) return;
		for (let t of e) w.current.add(t.id);
		w.current.size > 500 && (w.current = new Set([...w.current].slice(-500)));
		let t = Date.now() - ni;
		d((n) => [...n, ...e].filter((e) => !e.at || e.at >= t).slice(-6));
	}, [k]), (0, _.useEffect)(() => {
		if (f || !u.length) return;
		let [e, ...t] = u;
		d(t), p(e);
	}, [f, u]), (0, _.useEffect)(() => {
		f && h(f);
	}, [f]);
	let A = (e, t) => {
		if (typeof document > "u") return null;
		let n = C.current?.offsetParent || document.querySelector(".netwrap");
		if (!n) return null;
		let r = Array.from(document.querySelectorAll(".pn-node")), i = String(e || "").toLowerCase(), a = String(t || "").toLowerCase(), o = I(i), s = i && r.find((e) => I(e.dataset.role || "").toLowerCase() === o) || a && r.find((e) => String(e.getAttribute("aria-label") || "").toLowerCase().includes(a)) || null;
		if (!s) return null;
		let c = n.getBoundingClientRect(), l = s.getBoundingClientRect();
		return {
			x: l.left - c.left + l.width / 2,
			y: l.top - c.top,
			midY: l.top - c.top + l.height * .42,
			w: c.width,
			h: c.height
		};
	}, j = (e) => {
		let t = C.current?.offsetWidth || 240, n = C.current?.offsetHeight || 120, r = e?.w || 480, i = e?.h || 220;
		return {
			x: Math.min(r - t / 2 - 8, Math.max(t / 2 + 8, e?.x ?? r / 2)),
			y: Math.min(i - 4, Math.max(n + 12, e?.y ?? n + 12))
		};
	};
	(0, _.useEffect)(() => {
		if (!f) {
			S(null);
			return;
		}
		let e = () => S(j(A(f.role, f.castName)));
		e();
		let t = setInterval(e, 500);
		return window.addEventListener("resize", e), () => {
			clearInterval(t), window.removeEventListener("resize", e);
		};
	}, [f]), (0, _.useEffect)(() => {
		if (!f) return;
		let e = E.current + 1;
		if (E.current = e, O(), v(!1), b(null), c) return () => O();
		let t = f.durationMs || oi(f.text), n = !!a || Oa(), r = f.toRole ? A(f.toRole, f.toName) : null, i = A(f.role, f.castName) || x;
		for (let e of [r, i]) e && e.midY === void 0 && (e.midY = e.y);
		let o = () => {
			e === E.current && (b(null), v(!1), p(null));
		};
		return D(() => {
			e === E.current && v(!0);
		}, Math.max(0, t - Ta)), D(() => {
			e === E.current && (!i || !r ? o() : n ? (b({
				jump: !0,
				from: i,
				to: r,
				color: f.color,
				text: f.text,
				fromName: f.speaker,
				toName: f.toName
			}), D(o, Da)) : (b({
				jump: !1,
				from: i,
				to: r,
				color: f.color,
				text: f.text,
				fromName: f.speaker,
				toName: f.toName
			}), D(o, Ea)));
		}, t), () => {
			e === E.current && (E.current += 1), O();
		};
	}, [
		f,
		c,
		a
	]), (0, _.useEffect)(() => () => O(), []);
	let M = f || m, ee = !f && !u.length && !k.length, P = () => {
		M && l(!0);
	}, te = M ? [
		M.roleLabel || M.role,
		M.level ? "Lv " + M.level : "",
		M.identityKey && M.identityKey !== M.role ? "ID " + M.identityKey : "",
		M.toName ? "an " + M.toName : ""
	].filter(Boolean).join(" · ") : "";
	return /* @__PURE__ */ (0, H.jsxs)(H.Fragment, { children: [
		f && x ? /* @__PURE__ */ (0, H.jsxs)("button", {
			ref: C,
			type: "button",
			className: "l4-buehnen-bubble" + (g ? " is-dispatching" : ""),
			"aria-live": "polite",
			title: "Ganzen Bühnen-Text öffnen",
			onClick: P,
			style: {
				left: `${x.x}px`,
				top: `${x.y}px`,
				"--bubble-accent": f.color.accent,
				"--bubble-strip": f.color.strip,
				"--bubble-paper": f.color.paper,
				"--bubble-ink": f.color.ink
			},
			children: [
				/* @__PURE__ */ (0, H.jsxs)("span", {
					className: "l4-bt-name",
					"aria-label": "Gilden-Identität",
					children: [/* @__PURE__ */ (0, H.jsx)("span", {
						className: "l4-bt-kicker",
						children: "Gilde"
					}), /* @__PURE__ */ (0, H.jsx)("b", { children: f.speaker })]
				}),
				/* @__PURE__ */ (0, H.jsxs)("span", {
					className: "l4-bt-cast",
					"aria-label": "Figur auf der Bühne",
					children: [
						/* @__PURE__ */ (0, H.jsx)("i", {
							style: { background: f.castAccent },
							"aria-hidden": "true"
						}),
						"Figur ",
						/* @__PURE__ */ (0, H.jsx)("b", { children: f.castName }),
						f.toName ? /* @__PURE__ */ (0, H.jsxs)("em", { children: ["→ ", f.toName] }) : null
					]
				}),
				/* @__PURE__ */ (0, H.jsx)("span", {
					className: "l4-bt-line",
					children: f.text
				}),
				/* @__PURE__ */ (0, H.jsx)("span", {
					className: "l4-bt-meta",
					children: te
				})
			]
		}) : null,
		ee ? /* @__PURE__ */ (0, H.jsxs)("button", {
			type: "button",
			className: "l4-buehnen-bubble is-idle",
			title: "Ganzen Bühnen-Text öffnen",
			onClick: () => l(!0),
			style: {
				left: "50%",
				top: "38%"
			},
			children: [/* @__PURE__ */ (0, H.jsx)("span", {
				className: "l4-bt-kicker",
				children: "Bühne"
			}), /* @__PURE__ */ (0, H.jsx)("span", {
				className: "l4-bt-line",
				children: "Die Bühne wartet auf den ersten Zug."
			})]
		}) : null,
		y ? /* @__PURE__ */ (0, H.jsx)("svg", {
			className: "l4-dialog-route",
			"aria-hidden": "true",
			children: /* @__PURE__ */ (0, H.jsx)("line", {
				x1: y.jump ? y.to.x : y.from.x,
				y1: y.jump ? y.to.midY : y.from.midY,
				x2: y.to.x,
				y2: y.to.midY,
				stroke: y.color.accent
			})
		}) : null,
		y ? /* @__PURE__ */ (0, H.jsxs)("div", {
			className: "l4-dialog-letter" + (y.jump ? " is-jump" : ""),
			"aria-hidden": "true",
			style: {
				left: `${y.jump ? y.to.x : y.from.x}px`,
				top: `${y.jump ? y.to.midY : y.from.midY}px`,
				"--lx": `${y.to.x - y.from.x}px`,
				"--ly": `${y.to.midY - y.from.midY}px`,
				"--letter-paper": y.color.paper,
				"--letter-ink": y.color.ink,
				"--letter-accent": y.color.accent
			},
			children: [
				/* @__PURE__ */ (0, H.jsx)("span", { className: "l4-letter-flap" }),
				/* @__PURE__ */ (0, H.jsxs)("span", {
					className: "l4-letter-route",
					children: [
						y.fromName,
						" ",
						/* @__PURE__ */ (0, H.jsx)("i", { children: "→" }),
						" ",
						y.toName || "Bühne"
					]
				}),
				/* @__PURE__ */ (0, H.jsx)("span", {
					className: "l4-letter-text",
					children: y.text
				})
			]
		}) : null,
		c && M ? /* @__PURE__ */ (0, H.jsx)("div", {
			className: "l4-bt-full-backdrop",
			role: "presentation",
			onMouseDown: (e) => {
				e.target === e.currentTarget && l(!1);
			},
			children: /* @__PURE__ */ (0, H.jsxs)("section", {
				className: "l4-bt-full",
				role: "dialog",
				"aria-modal": "true",
				"aria-label": "Bühnen-Text",
				children: [
					/* @__PURE__ */ (0, H.jsxs)("header", {
						className: "l4-bt-full-head",
						children: [
							/* @__PURE__ */ (0, H.jsxs)("span", {
								className: "l4-bt-name is-full",
								style: {
									"--bubble-strip": M.color.strip,
									"--bubble-paper": M.color.paper
								},
								children: [/* @__PURE__ */ (0, H.jsx)("span", {
									className: "l4-bt-kicker",
									children: "Gilde"
								}), /* @__PURE__ */ (0, H.jsx)("b", { children: M.speaker })]
							}),
							/* @__PURE__ */ (0, H.jsxs)("span", {
								className: "l4-bt-cast is-full",
								children: [
									/* @__PURE__ */ (0, H.jsx)("i", {
										style: { background: M.castAccent },
										"aria-hidden": "true"
									}),
									"Figur ",
									/* @__PURE__ */ (0, H.jsx)("b", { children: M.castName }),
									M.toName ? /* @__PURE__ */ (0, H.jsxs)("em", { children: ["→ ", M.toName] }) : null
								]
							}),
							/* @__PURE__ */ (0, H.jsx)("button", {
								type: "button",
								className: "ghost",
								onClick: () => l(!1),
								children: "schließen"
							})
						]
					}),
					/* @__PURE__ */ (0, H.jsx)("p", {
						className: "l4-bt-full-line",
						children: M.text
					}),
					/* @__PURE__ */ (0, H.jsx)("p", {
						className: "l4-bt-full-quote",
						children: te
					})
				]
			})
		}) : null
	] });
}
// factory/web/GuildHall.jsx
var Aa = te, ja = Object.freeze({
	shinon: "Orchestration · Ranking · Error-Detection",
	vannon: "System-Maintainer · Contract · Issue-Reporting",
	lhytaria: "Offjobs · Hintergrund-Edit",
	lillith: "Gegenprobe · Inverse Dialoge · Ton-zu-Metrik",
	jenova: "Skill-Fusion · Kausalitaet · Musterchecks"
});
function Ma(e) {
	return ja[e?.id] || "Legacy-Agent";
}
function Na(e, t = 190) {
	let n = String(e || "").replace(/\s+/g, " ").trim();
	return n.length > t ? `${n.slice(0, t - 1)}…` : n;
}
function Pa(e, t) {
	let n = Array.isArray(e?.legacy) ? e.legacy : [];
	return n.find((e) => e.agentKey === `legacy-${t.id}`) || n.find((e) => e.name === t.name) || null;
}
function Fa({ core: e, member: t, index: n, selected: r, onSelect: i }) {
	let a = !t, o = oa(e.id);
	return /* @__PURE__ */ (0, H.jsxs)("button", {
		type: "button",
		className: "gh-fig" + (r ? " is-on" : "") + (a ? " is-empty" : ""),
		style: { "--gh-accent": e.accent },
		"aria-pressed": r,
		"aria-label": `${e.name}, ${e.perspective}${t ? `, ${t.agentKey}` : ", kein Runtime-Agent"}`,
		onClick: () => i(n),
		onFocus: () => i(n),
		"data-role": e.role,
		children: [/* @__PURE__ */ (0, H.jsx)("span", {
			className: "gh-figure",
			"aria-hidden": "true",
			children: o ? /* @__PURE__ */ (0, H.jsxs)(H.Fragment, { children: [/* @__PURE__ */ (0, H.jsx)("span", {
				className: "gh-sil gh-pose-a",
				style: {
					WebkitMaskImage: `url("${la(e.id, "a")}")`,
					maskImage: `url("${la(e.id, "a")}")`
				}
			}), /* @__PURE__ */ (0, H.jsx)("span", {
				className: "gh-sil gh-pose-b",
				style: {
					WebkitMaskImage: `url("${la(e.id, "b")}")`,
					maskImage: `url("${la(e.id, "b")}")`
				}
			})] }) : /* @__PURE__ */ (0, H.jsx)("span", {
				className: "gh-sil gh-sil-missing",
				children: "Bild fehlt"
			})
		}), /* @__PURE__ */ (0, H.jsxs)("span", {
			className: "gh-plate",
			children: [
				/* @__PURE__ */ (0, H.jsx)("b", { children: e.name }),
				/* @__PURE__ */ (0, H.jsx)("span", {
					className: "gh-plate-role",
					children: e.perspective
				}),
				/* @__PURE__ */ (0, H.jsx)("span", {
					className: "gh-plate-id",
					children: t ? t.agentKey : "Kein Runtime-Agent"
				})
			]
		})]
	});
}
function Ia({ skills: e }) {
	let t = Array.isArray(e) ? e : [];
	return t.length ? /* @__PURE__ */ (0, H.jsx)("ul", {
		className: "gh-skills",
		children: t.slice(0, 8).map((e) => /* @__PURE__ */ (0, H.jsxs)("li", {
			className: e.isSecretPower ? "is-secret" : "",
			children: [/* @__PURE__ */ (0, H.jsx)("span", {
				className: "gh-skill-name",
				children: e.name
			}), /* @__PURE__ */ (0, H.jsxs)("span", {
				className: "gh-skill-meta",
				children: [
					e.isSecretPower ? "⚡ " : "",
					"Lv ",
					e.level,
					e.domain ? ` · ${e.domain}` : ""
				]
			})]
		}, e.key || e.name))
	}) : /* @__PURE__ */ (0, H.jsx)("p", {
		className: "gh-note",
		children: "Noch kein Skill im Pool. Arbeit fuellt ihn, nicht die Uhr."
	});
}
function La({ store: e, open: t, onClose: n }) {
	let r = V(e, (e) => e.guild), i = V(e, (e) => !!e.guildLoading), [a, o] = (0, _.useState)(0), s = (0, _.useRef)(null), c = (0, _.useRef)(n);
	c.current = n, (0, _.useEffect)(() => {
		if (!t) return;
		e.loadGuild?.(), o(0);
		let n = (e) => {
			e.key === "Escape" ? (e.stopPropagation(), c.current()) : e.key === "ArrowRight" || e.key === "ArrowDown" ? (e.preventDefault(), o((e) => (e + 1) % Aa.length)) : (e.key === "ArrowLeft" || e.key === "ArrowUp") && (e.preventDefault(), o((e) => (e - 1 + Aa.length) % Aa.length));
		};
		return document.addEventListener("keydown", n), requestAnimationFrame(() => s.current?.focus?.()), () => document.removeEventListener("keydown", n);
	}, [t, e]);
	let l = (0, _.useMemo)(() => Aa.map((e) => ({
		core: e,
		member: Pa(r, e)
	})), [r]);
	if (!t) return null;
	let u = l[a] || l[0], d = u?.member || null, f = (r?.team || []).filter((e) => e.role !== u?.core.role).slice(0, 10), p = Array.isArray(r?.identities) ? r.identities.length : 0, m = Number(r?.teamSize) || 12, h = Array.isArray(r?.legacy) ? r.legacy.length : 0;
	return /* @__PURE__ */ (0, H.jsx)("div", {
		className: "gh-backdrop",
		role: "presentation",
		onMouseDown: (e) => {
			e.target === e.currentTarget && n();
		},
		children: /* @__PURE__ */ (0, H.jsxs)("section", {
			className: "gh-window",
			role: "dialog",
			"aria-modal": "true",
			"aria-label": "Gilde",
			tabIndex: -1,
			ref: s,
			children: [/* @__PURE__ */ (0, H.jsxs)("header", {
				className: "gh-head",
				children: [
					/* @__PURE__ */ (0, H.jsxs)("div", {
						className: "gh-head-title",
						children: [/* @__PURE__ */ (0, H.jsx)("span", {
							className: "gh-kicker",
							children: "Gilde"
						}), /* @__PURE__ */ (0, H.jsx)("b", { children: "Die fünf Perspektiven" })]
					}),
					/* @__PURE__ */ (0, H.jsx)("span", {
						className: "gh-count",
						children: r ? `Legacy ${h}/5 · Projektteam ${(r.team || []).length}/${m} · Pool ${p}` : "wird geladen"
					}),
					/* @__PURE__ */ (0, H.jsx)("button", {
						type: "button",
						className: "gh-close ghost",
						onClick: n,
						"aria-label": "Gilde schließen",
						children: "schließen"
					})
				]
			}), /* @__PURE__ */ (0, H.jsxs)("div", {
				className: "gh-body",
				children: [/* @__PURE__ */ (0, H.jsxs)("div", {
					className: "gh-hall",
					children: [
						/* @__PURE__ */ (0, H.jsx)("div", {
							className: "gh-arch",
							"aria-hidden": "true"
						}),
						/* @__PURE__ */ (0, H.jsx)("div", {
							className: "gh-figures",
							children: l.map(({ core: e, member: t }, n) => /* @__PURE__ */ (0, H.jsx)(Fa, {
								core: e,
								member: t,
								index: n,
								selected: n === a,
								onSelect: o
							}, e.id))
						}),
						/* @__PURE__ */ (0, H.jsx)("div", {
							className: "gh-floor",
							"aria-hidden": "true"
						}),
						/* @__PURE__ */ (0, H.jsxs)("p", {
							className: "gh-hint",
							children: ["Zeigen, anklicken oder Pfeiltasten: die Figur wechselt die Pose.", i ? " Gilde wird neu geladen …" : ""]
						})
					]
				}), /* @__PURE__ */ (0, H.jsxs)("aside", {
					className: "gh-detail",
					"aria-live": "polite",
					children: [
						/* @__PURE__ */ (0, H.jsx)("span", {
							className: "gh-kicker",
							children: "Gewählt"
						}),
						/* @__PURE__ */ (0, H.jsxs)("div", {
							className: "gh-id-head",
							children: [oa(u?.core.id) ? /* @__PURE__ */ (0, H.jsx)("img", {
								className: "gh-photo",
								src: ua(u?.core.id),
								alt: "",
								draggable: "false"
							}) : /* @__PURE__ */ (0, H.jsx)("span", {
								className: "gh-photo gh-photo-missing",
								children: "Bild fehlt"
							}), /* @__PURE__ */ (0, H.jsxs)("div", {
								className: "gh-id-copy",
								children: [/* @__PURE__ */ (0, H.jsx)("h3", { children: u?.core.name }), /* @__PURE__ */ (0, H.jsx)("p", {
									className: "gh-perspective",
									children: u?.core.perspective
								})]
							})]
						}),
						d ? /* @__PURE__ */ (0, H.jsxs)(H.Fragment, { children: [
							/* @__PURE__ */ (0, H.jsxs)("div", {
								className: "gh-identity",
								children: [
									/* @__PURE__ */ (0, H.jsx)("b", { children: d.name }),
									/* @__PURE__ */ (0, H.jsx)("span", { children: d.roleLabel || d.role }),
									/* @__PURE__ */ (0, H.jsxs)("span", {
										className: "gh-model",
										children: [
											d.provider || "—",
											" / ",
											d.model || "kein Modell"
										]
									})
								]
							}),
							d.level === void 0 ? null : /* @__PURE__ */ (0, H.jsxs)("div", {
								className: "gh-xp",
								children: [/* @__PURE__ */ (0, H.jsxs)("div", {
									className: "gh-xp-head",
									children: [/* @__PURE__ */ (0, H.jsxs)("span", { children: ["Level ", d.level] }), /* @__PURE__ */ (0, H.jsxs)("span", { children: [
										d.xp,
										" / ",
										d.nextThreshold ?? "—",
										" EP"
									] })]
								}), /* @__PURE__ */ (0, H.jsx)("div", {
									className: "gh-xp-bar",
									"aria-hidden": "true",
									children: /* @__PURE__ */ (0, H.jsx)("i", { style: { width: `${Math.max(2, Math.min(100, Number(d.progressPct) || 0))}%` } })
								})]
							}),
							/* @__PURE__ */ (0, H.jsx)("h4", { children: "Zustand" }),
							/* @__PURE__ */ (0, H.jsx)("p", {
								className: "gh-state",
								children: Na(d.status || d.statusState || "ruht", 240)
							}),
							/* @__PURE__ */ (0, H.jsx)("h4", { children: "Skills" }),
							/* @__PURE__ */ (0, H.jsx)(Ia, { skills: d.skills }),
							/* @__PURE__ */ (0, H.jsx)("h4", { children: "Belege" }),
							/* @__PURE__ */ (0, H.jsxs)("dl", {
								className: "gh-stats",
								children: [
									/* @__PURE__ */ (0, H.jsxs)("div", { children: [/* @__PURE__ */ (0, H.jsx)("dt", { children: "Aufträge" }), /* @__PURE__ */ (0, H.jsx)("dd", { children: d.stats?.jobs ?? d.jobs ?? 0 })] }),
									/* @__PURE__ */ (0, H.jsxs)("div", { children: [/* @__PURE__ */ (0, H.jsx)("dt", { children: "sauber" }), /* @__PURE__ */ (0, H.jsx)("dd", { children: d.stats ? d.stats.completed : "nicht erfasst" })] }),
									/* @__PURE__ */ (0, H.jsxs)("div", { children: [/* @__PURE__ */ (0, H.jsx)("dt", { children: "gescheitert" }), /* @__PURE__ */ (0, H.jsx)("dd", { children: d.stats ? d.stats.failed : "nicht erfasst" })] }),
									/* @__PURE__ */ (0, H.jsxs)("div", { children: [/* @__PURE__ */ (0, H.jsx)("dt", { children: "Identität" }), /* @__PURE__ */ (0, H.jsx)("dd", { children: d.agentKey || d.id })] })
								]
							})
						] }) : /* @__PURE__ */ (0, H.jsxs)("p", {
							className: "gh-note",
							children: [
								"Kein Runtime-Agent. Diese Figur hat noch keine Zeile in der Agentenregistrierung.",
								` ${Ma(u?.core)}`,
								" ist der vorgesehene Systemauftrag, nicht der Nachweis, dass er schon laeuft."
							]
						}),
						f.length ? /* @__PURE__ */ (0, H.jsxs)(H.Fragment, { children: [/* @__PURE__ */ (0, H.jsx)("h4", { children: "Projektteam" }), /* @__PURE__ */ (0, H.jsx)("ul", {
							className: "gh-others",
							children: f.map((e) => /* @__PURE__ */ (0, H.jsxs)("li", { children: [/* @__PURE__ */ (0, H.jsx)("b", { children: e.name }), /* @__PURE__ */ (0, H.jsxs)("span", { children: [
								e.roleLabel || e.role,
								" · Lv ",
								e.level
							] })] }, e.id))
						})] }) : null
					]
				})]
			})]
		})
	});
}
// factory/web/Letters.jsx
var Ra = 8200, za = 500;
function Ba({ store: e }) {
	let t = V(e, (e) => e.board), n = V(e, (e) => e.boardLoaded), r = V(e, (e) => e.recentEvents), i = V(e, (e) => e.guild), a = (0, _.useRef)(/* @__PURE__ */ new Set()), o = (0, _.useRef)(!1), s = (0, _.useRef)(/* @__PURE__ */ new Set()), c = (0, _.useRef)(!1), l = (0, _.useRef)(/* @__PURE__ */ new Set()), [u, d] = (0, _.useState)([]), f = (e) => {
		if (e.length) {
			for (let t of e) {
				let e = setTimeout(() => {
					l.current.delete(e), d((e) => e.filter((e) => e.key !== t.key));
				}, Ra);
				l.current.add(e);
			}
			d((t) => [...t, ...e].slice(-6));
		}
	};
	return (0, _.useEffect)(() => {
		if (!n) return;
		let e = xi(t, r);
		if (!o.current) {
			for (let t of e) a.current.add(t.key);
			o.current = !0;
			return;
		}
		let i = e.filter((e) => !a.current.has(e.key));
		for (let e of i) a.current.add(e.key);
		a.current.size > za && (a.current = new Set([...a.current].slice(-500))), f(i);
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
		s.current.size > za && (s.current = new Set([...s.current].slice(-500))), f(t);
	}, [i]), (0, _.useEffect)(() => () => {
		for (let e of l.current) clearTimeout(e);
		l.current.clear();
	}, []), /* @__PURE__ */ (0, H.jsx)("div", {
		className: "l4-letter-layer",
		"aria-hidden": "true",
		children: u.map((e) => /* @__PURE__ */ (0, H.jsxs)("div", {
			className: "l4-letter is-" + e.kind,
			children: [
				/* @__PURE__ */ (0, H.jsx)("span", { className: "l4-letter-flap" }),
				/* @__PURE__ */ (0, H.jsxs)("span", {
					className: "l4-letter-route",
					children: [
						e.from,
						" ",
						/* @__PURE__ */ (0, H.jsx)("i", { children: "→" }),
						" ",
						e.to
					]
				}),
				/* @__PURE__ */ (0, H.jsx)("span", {
					className: "l4-letter-text",
					children: e.text
				})
			]
		}, e.key))
	});
}
// factory/web/TeamGrowth.jsx
function Va(e) {
	return (e?.skills || []).map((e) => e?.name).filter(Boolean).join(", ");
}
function Ha({ store: e }) {
	let t = V(e, (e) => e.guild), n = V(e, (e) => !!e.guildLoading), r = V(e, (e) => e.guildError || ""), i = t?.team || [], a = (0, _.useMemo)(() => be(i.map((e) => ({
		id: e.id,
		role: e.role
	}))), [i]), o = Number(t?.pool?.total || t?.identities?.length || 0);
	return t ? /* @__PURE__ */ (0, H.jsxs)("details", {
		className: "l4-team-growth",
		children: [/* @__PURE__ */ (0, H.jsxs)("summary", { children: [
			"Team · ",
			i.length,
			" aus ",
			o,
			/* @__PURE__ */ (0, H.jsx)("span", { children: " · XP + Router" })
		] }), /* @__PURE__ */ (0, H.jsxs)("div", {
			className: "l4-tg-list",
			children: [
				i.length ? /* @__PURE__ */ (0, H.jsxs)("div", {
					className: "l4-tg-row is-guild l4-tg-head",
					"aria-hidden": "true",
					children: [
						/* @__PURE__ */ (0, H.jsx)("span", { children: "Person" }),
						/* @__PURE__ */ (0, H.jsx)("span", { children: "Lv" }),
						/* @__PURE__ */ (0, H.jsx)("span", { children: "EP" }),
						/* @__PURE__ */ (0, H.jsx)("span", { children: "Score" })
					]
				}) : null,
				i.map((e) => {
					let t = Math.round(Number(e.score || 0) * 100), n = [
						e.reason,
						Va(e) ? `Skills: ${Va(e)}` : "",
						e.latest?.status
					].filter(Boolean).join("\n");
					return /* @__PURE__ */ (0, H.jsxs)("div", {
						className: "l4-tg-row is-guild",
						title: n,
						children: [
							/* @__PURE__ */ (0, H.jsxs)("span", {
								className: "l4-tg-name",
								children: [
									/* @__PURE__ */ (0, H.jsx)("img", {
										className: "l4-tg-face",
										src: he(a.get(e.id) || "runner"),
										alt: "",
										width: 15,
										height: 15,
										loading: "lazy",
										decoding: "async"
									}),
									/* @__PURE__ */ (0, H.jsx)("b", { children: e.name }),
									/* @__PURE__ */ (0, H.jsx)("small", { children: e.roleLabel || e.role })
								]
							}),
							/* @__PURE__ */ (0, H.jsxs)("span", { children: ["Lv ", e.level || 1] }),
							/* @__PURE__ */ (0, H.jsxs)("span", { children: [e.xp || 0, " EP"] }),
							/* @__PURE__ */ (0, H.jsx)("em", {
								"aria-label": `Gilden-Score ${t} von 100`,
								title: `Gilden-Score ${t} von 100${e.reason ? " · " + e.reason : ""}`,
								children: t
							})
						]
					}, e.id);
				}),
				i.length ? null : /* @__PURE__ */ (0, H.jsx)("div", {
					className: "l4-tg-empty",
					children: "Kein Team gewählt. Unter „Modelle“ auswählen; die Gilde bildet daraus Identitäten."
				})
			]
		})]
	}) : !r && !n ? null : /* @__PURE__ */ (0, H.jsxs)("details", {
		className: "l4-team-growth",
		children: [/* @__PURE__ */ (0, H.jsxs)("summary", { children: ["Team · ", r ? "nicht lesbar" : "lädt …"] }), /* @__PURE__ */ (0, H.jsxs)("div", {
			className: "l4-tg-empty",
			children: [r ? `Gilde nicht lesbar: ${String(r).slice(0, 120)} ` : "Gilde lädt …", r ? /* @__PURE__ */ (0, H.jsx)("button", {
				type: "button",
				className: "sb-guild-pin",
				onClick: () => e.loadGuild?.(),
				children: "Erneut laden"
			}) : null]
		})]
	});
}
// factory/web/StageIsland.jsx
function Ua({ store: e }) {
	let t = V(e, (e) => e.status?.board || {});
	return /* @__PURE__ */ (0, H.jsxs)("div", {
		className: "legend",
		"aria-label": "Zustände der Zustellung",
		children: [
			/* @__PURE__ */ (0, H.jsxs)("span", { children: [
				/* @__PURE__ */ (0, H.jsx)("i", { className: "open" }),
				"zugestellt ",
				/* @__PURE__ */ (0, H.jsx)("b", {
					id: "lg-delivered",
					children: t.delivered || 0
				})
			] }),
			/* @__PURE__ */ (0, H.jsxs)("span", { children: [
				/* @__PURE__ */ (0, H.jsx)("i", { className: "fetched" }),
				"abgerufen ",
				/* @__PURE__ */ (0, H.jsx)("b", {
					id: "lg-fetched",
					children: t.fetched || 0
				})
			] }),
			/* @__PURE__ */ (0, H.jsxs)("span", { children: [
				/* @__PURE__ */ (0, H.jsx)("i", { className: "seen" }),
				"gelesen ",
				/* @__PURE__ */ (0, H.jsx)("b", {
					id: "lg-seen",
					children: t.seen || 0
				})
			] }),
			/* @__PURE__ */ (0, H.jsxs)("span", { children: [
				/* @__PURE__ */ (0, H.jsx)("i", { className: "done" }),
				"geantwortet ",
				/* @__PURE__ */ (0, H.jsx)("b", {
					id: "lg-done",
					children: t.done || 0
				})
			] })
		]
	});
}
function Wa({ store: e }) {
	let { jobs: t, runningJobs: n, recentEvents: r } = V(e, (e) => ({
		jobs: e.status?.jobs || [],
		runningJobs: e.status?.runningJobs || [],
		recentEvents: e.recentEvents || []
	})), i = n.length ? t.find((e) => e.id === n[0].id) || n[0] : t.find((e) => e.state === "running" || e.state === "waiting") || null, a = r.length ? r[r.length - 1] : null, o = i ? null : t.find((e) => e.state === "complete" || e.state === "failed"), s = !!i, c = i?.role || a?.role || o?.role || "", l = c ? mt(c) : null, u = String(a?.type || ""), d = i ? Et(i) : null, f = In({
		activeJob: i,
		latestEvent: a,
		recentCompleted: o,
		actorName: l?.name || c,
		phaseLabel: d?.label || "",
		taskShort: xt((i || o)?.task, 34),
		nowMs: Date.now()
	}), p = f.tagText, m = u.startsWith("routing.") ? " is-warn" : s ? " is-live" : "", h = f.summary;
	return /* @__PURE__ */ (0, H.jsxs)("button", {
		type: "button",
		className: "live-activity-card" + (s ? " is-live" : ""),
		onClick: () => {
			i?.id ? e.openJobDossier(i.id).catch(() => {}) : o?.id ? e.openJobDossier(o.id).catch(() => {}) : e.setMonitorTab("trace");
		},
		title: h,
		children: [
			/* @__PURE__ */ (0, H.jsx)("span", {
				className: "la-orb",
				"aria-hidden": "true"
			}),
			/* @__PURE__ */ (0, H.jsxs)("span", {
				className: "la-copy",
				children: [/* @__PURE__ */ (0, H.jsxs)("span", {
					className: "la-kicker",
					children: ["Live-Aktivität", /* @__PURE__ */ (0, H.jsx)("span", {
						className: "la-pill" + m,
						children: p
					})]
				}), /* @__PURE__ */ (0, H.jsx)("span", {
					className: "la-text",
					children: h
				})]
			}),
			/* @__PURE__ */ (0, H.jsxs)("span", {
				className: "la-bars",
				"aria-hidden": "true",
				children: [
					/* @__PURE__ */ (0, H.jsx)("i", {}),
					/* @__PURE__ */ (0, H.jsx)("i", {}),
					/* @__PURE__ */ (0, H.jsx)("i", {}),
					/* @__PURE__ */ (0, H.jsx)("i", {})
				]
			})
		]
	});
}
function Ga({ store: e }) {
	let { status: t, routing: n, board: r, connection: i, healthFilter: a } = V(e, (e) => ({
		status: e.status,
		routing: e.routing,
		board: e.board,
		connection: e.connection,
		healthFilter: e.healthFilter
	}), Me), o = qi(t || {
		jobs: [],
		agents: []
	}, n || { keys: [] }, r || { threads: [] }, { connection: i }).swarmHealth;
	return /* @__PURE__ */ (0, H.jsxs)("div", {
		className: "swarm-health-card",
		id: "swarm-health-hud",
		"data-overall": o.overall,
		"aria-label": "Team-Status",
		children: [/* @__PURE__ */ (0, H.jsxs)("div", {
			className: "sh-head",
			children: [
				/* @__PURE__ */ (0, H.jsx)("span", {
					className: "sh-orb sh-" + o.overall,
					"aria-hidden": "true"
				}),
				/* @__PURE__ */ (0, H.jsx)("span", {
					className: "sh-title",
					children: "Team-Status"
				}),
				/* @__PURE__ */ (0, H.jsx)("span", {
					className: "sh-overall sh-" + o.overall,
					children: o.overallLabel
				}),
				a ? /* @__PURE__ */ (0, H.jsx)("button", {
					type: "button",
					className: "sh-filter-reset",
					onClick: () => e.setHealthFilter(a),
					title: "Hervorhebung zurücksetzen",
					children: "Alle"
				}) : null,
				/* @__PURE__ */ (0, H.jsxs)("span", {
					className: "sh-score",
					children: [o.score, "%"]
				})
			]
		}), /* @__PURE__ */ (0, H.jsx)("div", {
			className: "sh-states",
			role: "group",
			"aria-label": "Zustände der Gefährten",
			children: zi.map((t) => {
				let n = o.counts[t.id] || 0, r = a === t.id;
				return /* @__PURE__ */ (0, H.jsxs)("button", {
					type: "button",
					className: "sh-chip sh-state-" + t.id + (r ? " is-on" : "") + (n === 0 ? " is-empty" : ""),
					"aria-pressed": r,
					onClick: () => e.setHealthFilter(t.id),
					title: `${t.label}: ${n} Gefährte${n === 1 ? "" : "n"} (Klick zum Hervorheben)`,
					children: [
						/* @__PURE__ */ (0, H.jsx)("span", {
							className: "sh-pulse-dot sh-state-" + t.id,
							"aria-hidden": "true"
						}),
						/* @__PURE__ */ (0, H.jsx)("span", {
							className: "sh-chip-label",
							children: t.label
						}),
						/* @__PURE__ */ (0, H.jsx)("b", {
							className: "sh-chip-count",
							children: n
						})
					]
				}, t.id);
			})
		})]
	});
}
function Ka({ store: e }) {
	let { progression: t, teamSlots: n } = V(e, (e) => ({
		progression: e.progression,
		teamSlots: e.teamSlots
	}), Me), r = Br(t, n), i = {
		calibrated_baseline: {
			label: "Basis: Geeicht",
			title: "Geeichte Baseline aktiv"
		},
		default_baseline: {
			label: "Basis: lokal",
			title: "Lokale Baseline aktiv"
		}
	}[r.calibrationBasis] || {
		label: "Basis: unbekannt",
		title: "Baseline unbekannt"
	}, a = i.label;
	return /* @__PURE__ */ (0, H.jsxs)("div", {
		className: "stage-skill-hud",
		id: "swarm-skill-hud",
		title: `Schwellen: ${(r.thresholds || []).join(" / ")} · ${i.title}`,
		children: [
			/* @__PURE__ */ (0, H.jsx)("span", {
				className: "baseline-pill",
				children: a
			}),
			/* @__PURE__ */ (0, H.jsxs)("span", { children: ["Talente ", /* @__PURE__ */ (0, H.jsx)("b", { children: r.skillsCount })] }),
			/* @__PURE__ */ (0, H.jsxs)("span", { children: ["⚡ Meisterkräfte ", /* @__PURE__ */ (0, H.jsx)("b", { children: r.secretPowers })] }),
			r.xpPenalties > 0 || r.redemptionBonuses > 0 ? /* @__PURE__ */ (0, H.jsxs)("span", { children: [
				r.xpPenalties > 0 ? /* @__PURE__ */ (0, H.jsxs)(H.Fragment, { children: ["−EP ", /* @__PURE__ */ (0, H.jsx)("b", { children: r.xpPenalties })] }) : null,
				r.xpPenalties > 0 && r.redemptionBonuses > 0 ? " · " : null,
				r.redemptionBonuses > 0 ? /* @__PURE__ */ (0, H.jsxs)(H.Fragment, { children: ["+Bonus ", /* @__PURE__ */ (0, H.jsx)("b", { children: r.redemptionBonuses })] }) : null
			] }) : null,
			r.fusionReadyAgents > 0 ? /* @__PURE__ */ (0, H.jsxs)("span", {
				className: "is-fuse-hot",
				children: [
					"⚡ ",
					/* @__PURE__ */ (0, H.jsx)("b", { children: r.fusionReadyAgents }),
					" verschmelzbar"
				]
			}) : null
		]
	});
}
function qa({ store: e, stages: t, stageView: n }) {
	return /* @__PURE__ */ (0, H.jsx)("div", {
		className: "stage-view-switch",
		role: "tablist",
		"aria-label": "Bühnenansicht",
		children: t.map((t) => /* @__PURE__ */ (0, H.jsx)("button", {
			type: "button",
			id: "stage-view-" + t.id,
			role: "tab",
			"aria-selected": n === t.id,
			className: "stage-view-btn" + (n === t.id ? " on" : ""),
			onClick: () => e.setStageView?.(t.id),
			children: t.label
		}, t.id))
	});
}
function Ja({ store: e, stageBridge: t, stages: n = [], focus: r = !1, onToggleFocus: i }) {
	let a = V(e, (e) => e.stageView || "swarm"), [o, s] = (0, _.useState)(!1), c = (0, _.useMemo)(() => n.find((e) => e.id === a) || n[0] || null, [n, a]);
	return (0, _.useEffect)(() => {
		a !== "swarm" && t?.setPointerTarget?.(null);
	}, [a, t]), /* @__PURE__ */ (0, H.jsxs)("section", {
		className: "panel net",
		id: "p-net",
		children: [
			/* @__PURE__ */ (0, H.jsxs)("div", {
				className: "phead stage-hud",
				children: [
					/* @__PURE__ */ (0, H.jsxs)("div", {
						className: "stage-hud-left",
						children: [/* @__PURE__ */ (0, H.jsxs)("div", {
							className: "stage-title-pill",
							children: [/* @__PURE__ */ (0, H.jsx)("span", {
								className: "stage-title-dot",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, H.jsx)("h2", { children: c?.label === "Routing" ? "Routing" : "Bühne" })]
						}), /* @__PURE__ */ (0, H.jsx)(qa, {
							store: e,
							stages: n,
							stageView: a
						})]
					}),
					a === "swarm" ? /* @__PURE__ */ (0, H.jsx)(Ua, { store: e }) : null,
					/* @__PURE__ */ (0, H.jsxs)("div", {
						className: "stage-hud-right",
						children: [/* @__PURE__ */ (0, H.jsxs)("div", {
							className: "pact",
							children: [
								/* @__PURE__ */ (0, H.jsx)("button", {
									className: "ghost",
									id: "guild-open",
									type: "button",
									title: "Gilden-Halle: fünf Perspektiven; fehlende Motive sind als Platzhalter markiert",
									onClick: () => s(!0),
									children: "Halle"
								}),
								/* @__PURE__ */ (0, H.jsx)("button", {
									className: "ghost focus-toggle" + (r ? " on" : ""),
									id: "focus-toggle",
									type: "button",
									"aria-pressed": r,
									title: "Fokus: nur die Bühne, Register und Monitor treten zurück (F)",
									onClick: i,
									children: "Fokus"
								}),
								/* @__PURE__ */ (0, H.jsx)("button", {
									className: "ghost",
									id: "config",
									type: "button",
									title: "Modelle: Provider, Modelle und Schlüssel konfigurieren",
									onClick: () => e.openConfigDossier(null, "config").catch((t) => e.showToast("Modelle nicht lesbar: " + t.message)),
									children: "Modelle"
								}),
								/* @__PURE__ */ (0, H.jsx)("button", {
									className: "ghost",
									id: "hist",
									type: "button",
									title: "Verlauf: Chronik der Läufe",
									onClick: () => e.openHistoryDossier("hist").catch((t) => e.showToast("Verlauf nicht lesbar: " + t.message)),
									children: "Verlauf"
								}),
								/* @__PURE__ */ (0, H.jsx)("button", {
									className: "ghost",
									id: "perf-open",
									type: "button",
									title: "Leistung und Qualitätsstufen",
									onClick: () => e.openPerfDossier("perf-open"),
									children: "Leistung"
								})
							]
						}), /* @__PURE__ */ (0, H.jsx)("span", {
							className: "hint",
							children: /* @__PURE__ */ (0, H.jsx)("span", {
								id: "net-hint",
								children: "bereit"
							})
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, H.jsxs)("div", {
				className: "netwrap",
				children: [
					c ? c.mount({
						store: e,
						stageBridge: t
					}) : null,
					/* @__PURE__ */ (0, H.jsx)(Ba, { store: e }),
					/* @__PURE__ */ (0, H.jsx)(ka, { store: e }),
					/* @__PURE__ */ (0, H.jsx)("button", {
						type: "button",
						className: "l4-idle-dialog-trigger",
						onClick: () => e.triggerIdleDialog(),
						children: "Idle-Dialog"
					})
				]
			}),
			a === "swarm" ? /* @__PURE__ */ (0, H.jsxs)("div", {
				className: "stage-bottom-hud",
				children: [
					/* @__PURE__ */ (0, H.jsxs)("div", {
						className: "stage-bottom-meta",
						children: [/* @__PURE__ */ (0, H.jsx)(Wa, { store: e }), /* @__PURE__ */ (0, H.jsx)(Ka, { store: e })]
					}),
					/* @__PURE__ */ (0, H.jsx)(Ga, { store: e }),
					/* @__PURE__ */ (0, H.jsx)(Ha, { store: e })
				]
			}) : null,
			/* @__PURE__ */ (0, H.jsx)(La, {
				store: e,
				open: o,
				onClose: () => s(!1)
			})
		]
	});
}
// factory/web/App.jsx
function Ya({ store: e, stageBridge: t }) {
	let n = (0, _.useMemo)(() => wa(), []), [r, i] = (0, _.useState)(!1), a = (0, _.useCallback)(() => i((e) => !e), []), { activeRailTab: o, activeMonitorTab: s } = V(e, e.selectors.layout), c = V(e, (e) => ({
		openPings: e.status?.board?.pings || 0,
		jobsTotal: (e.status?.jobs || []).length,
		liveCount: (e.status?.runningJobs || []).length
	})), l = n.list("rail"), u = n.list("monitor"), d = n.list("stage"), f = n.first("topbar"), p = n.first("sidebar"), m = (0, _.useCallback)((e) => {
		let t = e || document.querySelector(".dock"), n = document.documentElement;
		if (!t || !n?.style?.setProperty) return;
		let r = t.getBoundingClientRect ? t.getBoundingClientRect() : null, i = Math.round(Number(t.offsetHeight) || Number(r?.height) || 0);
		i > 0 && n.style.setProperty("--dock-h", `${i}px`);
	}, []);
	(0, _.useEffect)(() => {
		let t = (t) => {
			t.target.matches?.("input, textarea, select") || t.target?.isContentEditable ? t.key === "Escape" && !e.closeReleaseModal() && t.target.blur() : t.metaKey || t.ctrlKey || t.altKey || (t.key === "/" ? (t.preventDefault(), document.getElementById("task")?.focus()) : t.key === "c" ? (t.preventDefault(), e.setRailTab("chat"), requestAnimationFrame(() => document.getElementById("orch-chat-input")?.focus())) : t.key === "Escape" ? (i(!1), e.closeDrawer(), e.closeReleaseModal()) : t.key === "f" ? (t.preventDefault(), a()) : t.key === "r" ? e.refreshAll().catch(() => {}) : t.key === "p" ? document.getElementById("pause")?.click() : t.key === "1" ? (e.setStageView?.("swarm"), requestAnimationFrame(() => document.getElementById("p-net")?.scrollIntoView({ block: "start" }))) : t.key === "2" ? (e.setMonitorTab("ledger"), requestAnimationFrame(() => document.getElementById("p-ledger")?.scrollIntoView({ block: "start" }))) : t.key === "3" ? (e.setRailTab("mission"), requestAnimationFrame(() => document.getElementById("p-board")?.scrollIntoView({ block: "start" }))) : t.key === "4" ? (e.setMonitorTab("trace"), requestAnimationFrame(() => document.getElementById("p-trace")?.scrollIntoView({ block: "start" }))) : t.key === "5" && (e.setStageView?.("router"), requestAnimationFrame(() => document.getElementById("p-net")?.scrollIntoView({ block: "start" }))));
		}, n = () => m();
		return document.addEventListener("keydown", t), window.addEventListener("resize", n), m(), () => {
			document.removeEventListener("keydown", t), window.removeEventListener("resize", n);
		};
	}, [
		e,
		m,
		a
	]);
	let h = (e) => {
		let t = e.badge ? e.badge(c) : 0;
		return t ? `${e.label} · ${t}` : e.label;
	};
	return /* @__PURE__ */ (0, H.jsxs)("div", {
		id: "l4-root",
		"data-focus": r ? "on" : "off",
		children: [
			/* @__PURE__ */ (0, H.jsx)("a", {
				className: "skip",
				href: "#p-net",
				children: "zum Schwarm springen"
			}),
			f ? f.mount({ store: e }) : null,
			/* @__PURE__ */ (0, H.jsxs)("main", { children: [
				p ? p.mount({ store: e }) : null,
				/* @__PURE__ */ (0, H.jsx)(Ja, {
					store: e,
					stageBridge: t,
					stages: d,
					focus: r,
					onToggleFocus: a
				}),
				/* @__PURE__ */ (0, H.jsxs)("div", {
					className: "workspace-rail",
					"aria-label": "Arbeitsbereich",
					children: [
						/* @__PURE__ */ (0, H.jsx)("div", {
							className: "rail-nav",
							role: "tablist",
							"aria-label": "Ansichten",
							children: l.map((t) => /* @__PURE__ */ (0, H.jsx)("button", {
								type: "button",
								role: "tab",
								"aria-selected": o === t.id,
								className: "rail-tab" + (o === t.id ? " on" : ""),
								onClick: () => e.setRailTab(t.id),
								children: h(t)
							}, t.id))
						}),
						l.filter((e) => e.subnav).map((t) => /* @__PURE__ */ (0, H.jsx)("div", {
							className: "monitor-subnav",
							role: "tablist",
							"aria-label": "Monitor-Unteransichten",
							hidden: o !== t.id,
							children: u.map((t) => /* @__PURE__ */ (0, H.jsx)("button", {
								type: "button",
								className: "monitor-subtab" + (s === t.id ? " on" : ""),
								onClick: () => e.setMonitorTab(t.id),
								children: t.label
							}, t.id))
						}, t.id)),
						l.map((n) => /* @__PURE__ */ (0, H.jsxs)("div", {
							className: "rail-pane rail-pane-" + (n.pane || "full") + (o === n.id ? "" : " is-hidden"),
							children: [n.mount ? n.mount({
								store: e,
								stageBridge: t
							}) : null, n.pane === "monitor" ? u.map((n) => /* @__PURE__ */ (0, H.jsx)("div", {
								className: "monitor-pane" + (s === n.id ? "" : " is-hidden"),
								children: n.mount({
									store: e,
									stageBridge: t
								})
							}, n.id)) : null]
						}, n.id))
					]
				})
			] }),
			/* @__PURE__ */ (0, H.jsx)(nr, {
				store: e,
				onDockMeasure: m
			}),
			n.list("overlay").map((n) => /* @__PURE__ */ (0, H.jsx)(_.Fragment, { children: n.mount({
				store: e,
				stageBridge: t
			}) }, n.id))
		]
	});
}
// factory/web/main.jsx
var Xa = null;
function Za(e, { store: t, stageBridge: n }) {
	if (!e) throw Error("Mount-Container fehlt");
	if (Xa) try {
		Xa.unmount();
	} catch {}
	return e.innerHTML = "", Xa = (0, v.createRoot)(e), Xa.render(/* @__PURE__ */ (0, H.jsx)(Ya, {
		store: t,
		stageBridge: n
	})), { unmount: () => {
		try {
			Xa?.unmount();
		} catch {}
		Xa = null;
	} };
}
export { Ya as App, Za as mountL4App };
