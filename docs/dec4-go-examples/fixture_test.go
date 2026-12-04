package orderedexample

import "fmt"

func Example_ordered() {
	fmt.Println("first")
	fmt.Println("last")
	// Output:
	// first
	// last
}

func Example_unordered() {
	fmt.Println("second")
	fmt.Println("first")
	// Unordered output:
	// first
	// second
}

func Example_compileOnly() {
	_ = fmt.Sprintf("%s", "illustrative")
}
