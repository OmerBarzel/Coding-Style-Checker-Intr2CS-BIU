/*****************
 * Name: Test
 * ID: 1
 * Assignment: fixture
 *****************/
#include <stdio.h>

int globalCounter = 0; //>> 3.0.1
static int hiddenCounter = 5; //>> 3.0.1
const int limit = 10; //>> 3.0.1
int firstGlobal, secondGlobal; //>> 3.0.1
extern int givenElsewhere;
int providedByStaff = 3; // NOLINT

int main(void)
{
    static int calls = 0; //>> 3.0.1
    int local = 0;
    calls++;
    local++;
    printf("%d %d\n", calls, local);
    return 0;
}
