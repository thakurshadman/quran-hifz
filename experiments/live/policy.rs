// Session modes: memorization, live exam, delayed exam.
#[no_mangle]
pub extern "C" fn reveal(mode: u32, finished: bool) -> bool {
    finished || mode < 2
}
#[no_mangle]
pub extern "C" fn show_alert(mode: u32, finished: bool, confirmed: bool, corrected: bool) -> bool {
    reveal(mode, finished) && confirmed && !corrected
}
#[test]
fn timing() {
    for mode in 0..3 {
        assert_eq!(show_alert(mode,false,true,false),mode!=2);
        assert!(show_alert(mode,true,true,false));
        assert!(!show_alert(mode,true,false,false));
        assert!(!show_alert(mode,true,true,true));
    }
}
