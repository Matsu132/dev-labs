#[test]
fn bundled_fixture() {
    const DATA: &[u8] = include_bytes!("fixture.json");
    assert_eq!(DATA, b"{\"tools\":[]}\n");
    assert_eq!(DATA.len(), 13);
}
